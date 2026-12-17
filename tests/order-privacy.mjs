import assert from 'node:assert/strict';
import {initializeApp} from 'firebase/app';
import {getFirestore,connectFirestoreEmulator,doc,getDoc,setDoc,runTransaction,serverTimestamp,Timestamp} from 'firebase/firestore';
const projectId='demo-jopi-frete';
function client(uid,provider) {
  const db=getFirestore(initializeApp({projectId,apiKey:'demo',appId:'demo'},uid));
  connectFirestoreEmulator(db,'127.0.0.1',8098,{mockUserToken:{sub:uid,email:uid+'@example.test',email_verified:true,firebase:{sign_in_provider:provider,identities:{}}}});
  return db;
}
const admin=client('tester-admin','google.com'), customer=client('tester-customer','google.com'), oracle=client('superfrete-oracle-v1','custom');
import * as sdk from 'firebase/firestore'
import fs from 'node:fs'
import ts from 'typescript'
const mock={'firebase/firestore':sdk,'./customerAuth':{getCustomerAuth:()=>({app:customer.app,currentUser:{uid:'tester-customer',emailVerified:true},authStateReady:async()=>{}})},'./firebase':{getFirebaseApp:()=>customer.app}}
function load(name){
const out={}
new Function('exports','require',ts.transpileModule(fs.readFileSync('src/lib/'+name+'.ts','utf8'),{compilerOptions:{module:1,target:9}}).outputText)(out,id=>mock[id])
return out
}
mock['./catalogPages']={catalogPosition:()=>({catalogPage:'0',catalogIndex:0})}
mock['./orderNumber']=load('orderNumber')
const {prepareLines,preorderShipping,placeOrder}=load('orders')
global.localStorage={getItem:()=>null,setItem:()=>{}}
// Run only against a fresh Firestore emulator on 127.0.0.1:8098.
const seed=await fetch('http://127.0.0.1:8098/v1/projects/demo-jopi-frete/databases/(default)/documents/jopiAdmins/tester-admin@example.test',{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:{enabled:{booleanValue:true}}})})
assert(seed.ok)
const worker=client('infinitepay-oracle-v1','custom'), other=client('other','google.com')
const guest=getFirestore(initializeApp({projectId,apiKey:'demo',appId:'demo'},'guest'))
connectFirestoreEmulator(guest,'127.0.0.1',8098)
const denied=fn=>assert.rejects(fn,e=>e.code==='permission-denied')
const address={cep:'01001000',city:'São Paulo',address:'Rua Exemplo, 123',recipientName:'Cliente Teste'}
const local={...address,cep:'57074500',city:'Maceió'}
const cpf='12345678909',phone='82999999999'
const profile=db=>doc(db,'customers/tester-customer')
await setDoc(profile(customer),{firstName:'Cliente',lastName:'Teste',phone,cpf,defaultAddress:address,secondaryAddress:local,createdAt:serverTimestamp()})
for(const db of [guest,worker,other,admin,oracle]) await denied(()=>getDoc(profile(db)))
const directory=db=>doc(db,'customerDirectory/tester-customer')
const rows=(db,n=50)=>sdk.getDocs(sdk.query(sdk.collection(db,'customerDirectory'),sdk.limit(n)))
const entry={firstName:'Cliente',lastName:'Teste',createdAt:(await getDoc(profile(customer))).data().createdAt}
await denied(()=>setDoc(directory(other),entry))
await denied(()=>setDoc(directory(customer),{...entry,cpf}))
await denied(()=>setDoc(directory(customer),{...entry,firstName:'Falso'}))
await setDoc(directory(customer),entry)
for(const db of [guest,worker,other,customer,oracle]) await denied(()=>rows(db))
await denied(()=>rows(admin,51))
await denied(()=>sdk.getDocs(sdk.collection(admin,'customers')))
assert.deepEqual((await rows(admin)).docs[0].data(),entry)
const batch=sdk.writeBatch(other)
batch.set(doc(other,'customers/other'),{firstName:'Outro',lastName:'Teste',phone,createdAt:serverTimestamp()})
batch.set(doc(other,'customerDirectory/other'),{firstName:'Outro',lastName:'Teste',createdAt:serverTimestamp()})
await batch.commit()
const edit=sdk.writeBatch(other)
edit.update(doc(other,'customers/other'),{firstName:'Novo'})
edit.set(doc(other,'customerDirectory/other'),{firstName:'Novo',lastName:'Teste'},{merge:true})
await edit.commit()
assert.equal((await rows(admin)).docs.find(d=>d.id==='other').data().firstName,'Novo')
console.log('OK restricted customer directory, profile sync, no private fields')
await denied(()=>sdk.updateDoc(profile(other),{cpf}))
await denied(()=>setDoc(doc(other,'jopiAdmins','other@example.test'),{enabled:true}))
const products=Array.from({length:7},(_,i)=>({id:'demo-'+i,name:'Camisa '+i,price:100,inStock:true,isReadyDelivery:i<6,sizes:['M']}))
await setDoc(doc(admin,'catalogPages/0'),{items:products,details:'[]',count:1})
for (const p of products) await setDoc(doc(admin,'inventory',p.id),{quantity:20})
mock['./catalogPages'].catalogPosition=p=>({catalogPage:'0',catalogIndex:products.indexOf(p)})
const shipping={name:'PAC',cents:3200,days:6},free={name:'Frete grátis',cents:0,days:null},city={name:'Entrega local em Maceió',cents:0,days:null}
for(const [key,option] of [['01001000-1',shipping],['01001000-6',free],['57074500-1',city]])await setDoc(doc(oracle,'shippingRates',key),{expires:Timestamp.fromMillis(Date.now()+1800000),options:[option]})
const order=(items,addr,rate,digits,code='',campaign='')=>{
  const lines=prepareLines(items.map(i=>({product:products[i],quantity:1,size:'M'})),products)
  const {recipientName:name,...rest}=addr
  return placeOrder(lines,{name,phone,...rest,...(digits?{cpf:digits}:{})},'Pix',code,rate,code?20:0,campaign)
}
await denied(()=>order([0],address,shipping,''))
await denied(()=>order([0],address,shipping,'123'))
await denied(()=>order([0],local,city,cpf))
for(const rate of [city,preorderShipping(1)]){
  const result=await order([rate===city?0:6],local,rate)
  const data=(await getDoc(doc(customer,'orders',result.id))).data()
  assert(!data.hasDeliveryCpf && !data.delivery.cpf)
}
const {id}=await order([0],address,shipping,cpf)
const privateRef=db=>doc(db,'orderCpfs',id)
const orderRef=db=>doc(db,'orders',id)
for(const db of [customer,admin])assert(!('cpf' in (await getDoc(orderRef(db))).data().delivery))
await denied(()=>getDoc(orderRef(other)))
for(const db of [guest,customer,other,worker,oracle,admin])await denied(()=>getDoc(privateRef(db)))
await denied(()=>setDoc(privateRef(customer),{cpf}))
await denied(()=>setDoc(doc(customer,'orderCpfs','orphan'),{cpf}))
await denied(()=>sdk.updateDoc(orderRef(customer),{paymentState:'Pago'}))
await sdk.updateDoc(orderRef(worker),{paymentState:'Pago',status:'Pago',paidAt:serverTimestamp()})
assert.equal((await getDoc(privateRef(admin))).data().cpf,cpf)
for(const db of [guest,customer,other,worker,oracle,admin]){
  if(db!==admin)await denied(()=>getDoc(privateRef(db)))
  await denied(()=>sdk.getDocs(sdk.collection(db,'orderCpfs')))
  await denied(()=>sdk.deleteDoc(privateRef(db)))
}
await sdk.updateDoc(orderRef(admin),{status:'Cancelado'})
await denied(()=>getDoc(privateRef(admin)))
console.log('OK private CPF, profile access, local delivery, payment and cancellation')
const campaign=crypto.randomUUID()
await setDoc(doc(admin,'coupons','TEST20'),{campaign,percent:20,active:true,once:true,limit:5,expiresAt:null})
await order([6],address,preorderShipping(1),cpf)
await order([0,1,2,3,4,5],address,free,cpf,'TEST20',campaign)
console.log('OK preorder and six items with coupon')
process.exit()

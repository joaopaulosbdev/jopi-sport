import Link from 'next/link';

export default function LegalPage({ title, sections }: { title: string; sections: string[][] }) {
  return <article className="mx-auto max-w-3xl px-5 py-9 sm:py-14 text-[#e2e2e4]">
    <Link className="text-sm text-[#FFD900] hover:underline" href="/">← Voltar à loja</Link>
    <h1 className="mt-6 border-l-4 border-[#FFD900] pl-3 font-headline-sm uppercase text-3xl sm:text-4xl font-bold text-white">{title}</h1>
    <p className="mt-3 text-sm text-neutral-400">Jopi Sport Shop · Maceió, AL · Atualizado em 16 de dezembro de 2026</p>
    {sections.map(([heading, ...paragraphs]) => <section key={heading} className="mt-7 space-y-3">
      <h2 className="text-xl font-headline-sm font-semibold text-[#FFD900]">{heading}</h2>
      {paragraphs.map(p => <p key={p} className="leading-7">{p}</p>)}
    </section>)}
    <aside className="mt-8 bg-[#1e2021] p-5 leading-7">
      <h2 className="font-bold text-white">Atendimento e privacidade</h2>
      <p>Para falar sobre seu pedido ou seus dados, use o WhatsApp ou o e-mail. Se a dúvida for sobre uma compra, informe o número do pedido. Evite enviar CPF, senhas ou dados do cartão.</p>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[#FFD900] underline">
        <a href="https://wa.me/5582988630287" rel="noreferrer" target="_blank">(82) 98863-0287</a>
        <a className="break-all" href="mailto:jopisportshop@gmail.com">jopisportshop@gmail.com</a>
      </div>
    </aside>
  </article>;
}

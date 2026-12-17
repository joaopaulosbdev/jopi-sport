import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-5 py-16 text-center sm:py-24">
      <p className="font-mono text-sm font-bold text-[#FFD900]">ERRO 404</p>
      <h1 className="font-headline-md mt-3 uppercase text-white">Página não encontrada</h1>
      <p className="my-5 text-sm text-neutral-300">O link pode estar incompleto ou a página pode ter mudado de endereço.</p>
      <Link href="/" className="inline-flex min-h-12 items-center rounded bg-[#FFD900] px-6 font-bold text-black">Voltar à loja</Link>
    </section>
  );
}

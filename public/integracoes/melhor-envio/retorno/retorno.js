(() => {
  const params = new URLSearchParams(location.search);
  history.replaceState(null, "", location.pathname);
  const status = document.querySelector("#status");
  const copy = document.querySelector("#copy");
  if (params.has("error")) {
    status.textContent = "A autorização foi interrompida. Reinicie o teste pelo terminal da Oracle.";
    return;
  }
  const code = params.get("code");
  const state = params.get("state");
  if (!code || !state) return;

  const receipt = JSON.stringify({ state, code });
  status.textContent = "Copie o retorno e cole na janela SSH onde você iniciou o teste. O servidor vai conferir a autorização antes de consultar o frete.";
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(receipt);
      status.textContent = "Copiado. Cole no terminal da Oracle e pressione Enter.";
    } catch {
      const manual = document.querySelector("#manual");
      manual.hidden = false;
      manual.value = receipt;
      manual.select();
      status.textContent = "Copie o texto selecionado e cole no terminal da Oracle.";
    }
  });
})();

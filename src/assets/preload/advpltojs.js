function JsToAdvpl(codeType, content) {
  try {
    // 1. ROTA DA LISTAGEM PRINCIPAL (Tabela, Busca e Paginação)
    if (codeType === 'preLoad' || codeType === 'search_sc') {
      
      // Tenta converter para objeto para checar a página
      const parsed = typeof content === 'string' ? JSON.parse(content) : content;

      // SÓ salva no localStorage se for a PRIMEIRA página (cache inicial)
      if (!parsed.pagina || parsed.pagina === 1) {
          console.log("Salvando cache da página 1");
          localStorage.setItem('preLoad', typeof content === 'string' ? content : JSON.stringify(content));
      }

      // Envia para o Angular (Porta da Tabela)
      if (window.receberDadosProtheus) {
          window.receberDadosProtheus(content);
      }
    } 

    // 2. ROTA DOS DETALHES (Modal)
    else if (codeType === 'get_details') {
      console.log("Recebido detalhes da SC");
      
      // Envia para a porta exclusiva que criamos no Construtor do Angular
      if (window.receberDetalhesProtheus) {
          window.receberDetalhesProtheus(content);
      } else {
          console.error("Erro: Porta 'receberDetalhesProtheus' não encontrada no Angular.");
      }
    }

    // 3. ROTA DE PROCESSAMENTO (Aprovação em Lote, Aprovação Única e Rejeição)
    // Agrupamos os canais que retornam {"success": true}
    else if (codeType === 'approve_sc_batch' || codeType === 'reject_sc') {
      if (window.receberRetornoAprovacao) {
          window.receberRetornoAprovacao(content);
      }
    }

    // 4. FALLBACK / OUTROS COMANDOS
    else {
        if (window.receberDadosProtheus) {
            window.receberDadosProtheus(content);
        }
    }

  } catch (error) {
    console.error("Erro crítico no AdvplToJs:", error);
  }
}
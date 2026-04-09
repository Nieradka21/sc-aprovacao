import { Injectable, signal, NgZone } from '@angular/core';
import { ProJsToAdvplService } from '@totvs/protheus-lib-core';
import { ScRequest } from '../model/sc-request.model';

@Injectable({
  providedIn: 'root',
})
export class ProtheusService {
  // Signals para a interface reagir automaticamente
  public scList = signal<Array<any>>([]);
  public hasNext = signal<boolean>(false);

  constructor(
    private proJsToAdvplService: ProJsToAdvplService,
    private zone: NgZone // Necessário para atualizações vindas do advpltojs.js
  ) {
    this.checkInitialLoad();
    this.initListener();
    this.setupGlobalBridge();
  }

  /**
   * Ponte global para o arquivo advpltojs.js chamar diretamente (REVERTIDO PARA 1 PARÂMETRO)
   */
  private setupGlobalBridge() {
    (window as any).receberDadosProtheus = (content: any) => {
      // zone.run garante que o Angular renderize a mudança na tabela
      this.zone.run(() => {
        console.log('Dados recebidos via Ponte Global');
        this.processData(content);
      });
    };
  }

  private checkInitialLoad() {
    const savedData = localStorage.getItem('preLoad');
    if (savedData) {
      console.log('Carregando dados iniciais do LocalStorage');
      this.processData(savedData);
    }
  }

  private initListener() {
    // Mantemos o listener oficial da TOTVS como contingência
    this.proJsToAdvplService.buildListener('preLoad', (content: any) => {
      this.processData(content);
    });
  }

  private processData(content: any) {
    try {
      // 1. Converte para objeto se for string
      const parsed = typeof content === 'string' ? JSON.parse(content) : content;

      // 2. Extrai os dados validando o nome das propriedades
      const numPagina = parsed.pagina; 
      const novosItens = parsed.itens || [];
      const temMais = parsed.hasNext;

      // 3. MÁGICA DO PO UI: Adiciona $disabled para bloquear os checkboxes na tabela
      const itensTratados = novosItens.map((item: any) => ({
        ...item,
        $disabled: item.status !== 'B' // Só deixa o checkbox livre se for 'B' (Bloqueado)
      }));

      console.log(`[SERVICE] Processando Página: ${numPagina || 1}. Itens recebidos: ${itensTratados.length}`);

      if (numPagina === 1 || !numPagina) {
        // Carga inicial ou Busca Nova: substitui a lista
        this.scList.set(itensTratados);
      } else {
        // Página 2 em diante: CONCATENA os dados (Acúmulo da paginação)
        this.scList.update(listaAtual => [...listaAtual, ...itensTratados]);
        console.log(`[SERVICE] Lista atualizada. Total acumulado: ${this.scList().length}`);
      }

      // Atualiza o Signal que controla o botão "Carregar Mais"
      this.hasNext.set(!!temMais);

    } catch (e) {
      console.error('Falha ao processar dados no ProtheusService:', e);
    }
  }

  public sendToAdvpl(type: string, payload: any) {
    this.proJsToAdvplService.jsToAdvpl(type, JSON.stringify(payload));
  }
}
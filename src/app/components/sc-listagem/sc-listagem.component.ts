import { Component, ViewChild, computed, NgZone } from '@angular/core';
import {
  PoModalAction,
  PoModalComponent,
  PoNotificationService,
  PoPageFilter,
  PoTableAction,
  PoTableColumn,
} from '@po-ui/ng-components';
import { ScRequest } from '../../model/sc-request.model';
import { ProtheusService } from '../../services/protheus.service';

@Component({
  selector: 'app-sc-listagem',
  standalone: false,
  templateUrl: './sc-listagem.component.html',
})
export class ScListagemComponent {
  // 1. Referências de Modais
  @ViewChild('advancedFilterModal', { static: true })
  advancedFilterModal!: PoModalComponent;
  @ViewChild('modalDetalhes', { static: true })
  modalDetalhes!: PoModalComponent;

  // 2. Variáveis de Estado da Tela e Dados
  public filterStatus: Array<string> = [];
  public quickSearchValue: string = '';
  private currentPage = 1;
  public scDetalhada: any = { cabecalho: {}, itens: [] };
  public isLoadingDetails: boolean = false; // Controle do Loading do Modal

  // 3. Conexão com os dados da Service
  public scList = computed(() => this.protheusService.scList());
  public hasNext = computed(() => this.protheusService.hasNext());

  // Colunas específicas para a tabela de ITENS dentro do Modal
  public readonly itemColumns: Array<PoTableColumn> = [
    { property: 'item', label: 'Item', width: '80px' },
    { property: 'produto', label: 'Produto', width: '180px' },
    { property: 'descricao', label: 'Descrição' },
    { property: 'quantidade', label: 'Qtd.', type: 'number', width: '100px' },
    {
      property: 'preco',
      label: 'Preço',
      type: 'currency',
      format: 'BRL',
      width: '120px',
    },
    {
      property: 'total',
      label: 'Total',
      type: 'currency',
      format: 'BRL',
      width: '120px',
    },
  ];

  // 4. Configuração das Colunas da Tabela Principal
  public readonly columns: Array<PoTableColumn> = [
    { property: 'filial', label: 'Filial', width: '100px' },
    { property: 'numero', label: 'Número SC' },
    { property: 'solicitante', label: 'Solicitante' },
    { property: 'aprovador', label: 'Aprovador' },
    {
      property: 'status',
      label: 'Status',
      type: 'label',
      labels: [
        { value: 'L', color: 'color-11', label: 'Liberado' },
        { value: 'B', color: 'color-08', label: 'Bloqueado' },
        { value: 'R', color: 'color-07', label: 'Rejeitado' },
      ],
    },
  ];

  // 5. Configuração das Ações de Linha (Unificadas)
  public readonly actions: Array<PoTableAction> = [
    {
      label: 'Aprovar',
      action: this.approveSc.bind(this),
      icon: 'po-icon-ok',
      disabled: (row: any) => row.status !== 'B',
    },
    {
      label: 'Rejeitar',
      action: this.rejectSc.bind(this),
      icon: 'po-icon-close',
      type: 'danger',
      disabled: (row: any) => row.status !== 'B',
    },
    {
      label: 'Detalhes',
      action: this.verDetalhes.bind(this),
      icon: 'po-icon-eye',
    },
  ];

  // 6. Configuração de Filtros e Modais
  public readonly filterSettings: PoPageFilter = {
    action: this.onQuickSearch.bind(this),
    advancedAction: this.openAdvancedFilter.bind(this),
    placeholder: 'Número da SC...',
  };

  public readonly advancedFilterPrimaryAction: PoModalAction = {
    label: 'Aplicar Filtros',
    action: () => {
      this.currentPage = 1;
      this.sendFiltersToProtheus();
      this.advancedFilterModal.close();
    },
  };

  public readonly fecharModalAcao: PoModalAction = {
    label: 'Fechar',
    action: () => this.modalDetalhes.close(),
    danger: true,
  };

  constructor(
    private protheusService: ProtheusService,
    private poNotification: PoNotificationService,
    private zone: NgZone,
  ) {
    // Porta exclusiva para receber os detalhes do Protheus
    (window as any).receberDetalhesProtheus = (dados: any) => {
      this.zone.run(() => {
        const payload = typeof dados === 'string' ? JSON.parse(dados) : dados;
        this.scDetalhada = payload;
        this.isLoadingDetails = false;
      });
    };

    // NOVA PORTA: Escuta o retorno das aprovações/rejeições do AdvPL
    (window as any).receberRetornoAprovacao = (dados: any) => {
      this.zone.run(() => {
        const resp = typeof dados === 'string' ? JSON.parse(dados) : dados;

        if (resp.success) {
          this.poNotification.success('Operação realizada com sucesso!');
          // Atualiza a tela reativamente após a confirmação do banco
          this.currentPage = 1;
          this.sendFiltersToProtheus();
        } else {
          this.poNotification.error(
            resp.error || 'Erro durante o processamento no Protheus.',
          );
        }
      });
    };
  }

  // ==========================================
  // MÉTODOS DE BUSCA E PAGINAÇÃO
  // ==========================================

  private onQuickSearch(filterValue: string): void {
    this.quickSearchValue = filterValue;
    this.currentPage = 1;
    this.sendFiltersToProtheus();
  }

  private openAdvancedFilter(): void {
    this.advancedFilterModal.open();
  }

  private sendFiltersToProtheus(): void {
    this.protheusService.sendToAdvpl('search_sc', {
      termo: this.quickSearchValue,
      status: this.filterStatus,
      pagina: this.currentPage,
    });
  }

  public showMore(): void {
    this.currentPage++;
    this.sendFiltersToProtheus();
  }

  // ==========================================
  // MÉTODOS DE AÇÃO (APROVAR/REJEITAR/DETALHES)
  // ==========================================

  private approveSc(sc: ScRequest): void {
    this.poNotification.information(
      'Solicitação enviada. Aguardando processamento...',
    );

    const scsToApprove = [
      {
        filial: sc.filial,
        numero: sc.numero,
      },
    ];

    this.protheusService.sendToAdvpl('approve_sc_batch', {
      scs: scsToApprove,
    });
  }

  private rejectSc(sc: ScRequest): void {
    this.poNotification.information(
      'Solicitação enviada para rejeição. Aguardando...',
    );

    // Cria o array no mesmo formato da aprovação (lote de 1 item)
    const scsToReject = [
      {
        filial: sc.filial,
        numero: sc.numero,
      },
    ];

    // Mantém o canal 'reject_sc', mas agora envia o array 'scs'
    this.protheusService.sendToAdvpl('reject_sc', {
      scs: scsToReject,
    });
  }

  public approveSelected(): void {
    const selectedItems = this.scList().filter((sc: any) => sc.$selected);

    if (selectedItems.length === 0) {
      this.poNotification.warning('Selecione pelo menos uma SC para aprovar.');
      return;
    }

    const validScs = selectedItems.filter((sc: any) => sc.status === 'B');
    const invalidScs = selectedItems.filter((sc: any) => sc.status !== 'B');

    if (invalidScs.length > 0) {
      this.poNotification.warning(
        `${invalidScs.length} SC(s) ignorada(s) por não estarem com status 'Bloqueado'.`,
      );
    }

    if (validScs.length === 0) {
      return;
    }

    const scsToApprove = validScs.map((sc: any) => ({
      filial: sc.filial,
      numero: sc.numero,
    }));

    this.poNotification.information(
      `Enviando ${validScs.length} SC(s). Aguardando processamento...`,
    );

    this.protheusService.sendToAdvpl('approve_sc_batch', {
      scs: scsToApprove,
    });
  }

  private verDetalhes(sc: any): void {
    this.scDetalhada = { cabecalho: {}, itens: [] };
    this.isLoadingDetails = true;
    this.modalDetalhes.open();

    this.protheusService.sendToAdvpl('get_details', {
      filial: sc.filial,
      numero: sc.numero,
    });
  }

  // ==========================================
  // INTERCEPTADORES DE SELEÇÃO (PO UI FIX)
  // ==========================================

  public onRowSelect(row: any): void {
    if (row.status !== 'B') {
      setTimeout(() => {
        row.$selected = false;
        this.poNotification.warning(
          `A SC ${row.numero} não pode ser selecionada pois não está bloqueada.`,
        );
      });
    }
  }

  public onAllSelected(rows: any[]): void {
    let ignoradas = 0;

    setTimeout(() => {
      rows.forEach((row) => {
        if (row.status !== 'B') {
          row.$selected = false;
          ignoradas++;
        }
      });

      if (ignoradas > 0) {
        this.poNotification.warning(
          `${ignoradas} SC(s) ignorada(s) na seleção por não estarem bloqueadas.`,
        );
      }
    });
  }

  public get totalDaSC(): number {
    // Se não tiver itens, o total é 0
    if (!this.scDetalhada.itens || this.scDetalhada.itens.length === 0) {
      return 0;
    }

    // O 'reduce' passa por todas as linhas da tabela somando a coluna 'total'
    return this.scDetalhada.itens.reduce((soma: number, item: any) => {
      // O Number() garante que o cálculo não dê erro caso o Protheus mande como string
      return soma + (Number(item.total) || 0);
    }, 0);
  }
  
}

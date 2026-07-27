import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  History,
  Search,
  Printer,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  CheckSquare,
  Clock,
  ShieldCheck,
  AlertCircle,
  Factory,
} from 'lucide-react';
import { AtendimentoHistorico, StatusControle } from '../types';
import { formatNumberBR } from '../services/fefoEngine';

interface HistoricoViewProps {
  historicoList: AtendimentoHistorico[];
  onUpdateStatus?: (
    id: string,
    novoStatus: StatusControle,
    usuarioControle: string,
    observacao?: string
  ) => void;
  activeUserName?: string;
}

export const HistoricoView: React.FC<HistoricoViewProps> = ({
  historicoList,
  onUpdateStatus,
  activeUserName = 'Time de Controle SAP',
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('TODOS');

  const searchLower = searchTerm.toLowerCase().trim();
  const filteredHistory = historicoList.filter((item) => {
    const matchesSearch =
      !searchLower ||
      item.materialCode.toLowerCase().includes(searchLower) ||
      item.materialDesc.toLowerCase().includes(searchLower) ||
      item.loteSAP.toLowerCase().includes(searchLower) ||
      (item.conferenteNome || '').toLowerCase().includes(searchLower) ||
      (item.conferenteId || '').toLowerCase().includes(searchLower) ||
      (item.numeroReserva || '').toLowerCase().includes(searchLower) ||
      (item.linhaReserva || '').toLowerCase().includes(searchLower);

    const matchesStatus =
      statusFilter === 'TODOS' || (item.statusControle || 'Pendente') === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Calculate KPIs for Control Team
  const totalReservas = historicoList.length;
  const pendentesCount = historicoList.filter(
    (i) => !i.statusControle || i.statusControle === 'Pendente'
  ).length;
  const baixadosCount = historicoList.filter((i) => i.statusControle === 'Baixado no SAP').length;
  const auditadosCount = historicoList.filter((i) => i.statusControle === 'Auditado OK').length;
  const divergentesCount = historicoList.filter((i) => i.statusControle === 'Divergente').length;

  // Export to Excel XLSX
  const handleExportExcel = () => {
    const dataToExport = filteredHistory.map((item) => ({
      'ID Reserva': item.id,
      'Data / Hora': new Date(item.dataHora).toLocaleString('pt-BR'),
      'Nº Reserva Produção': item.numeroReserva || '-',
      'Linha / Destino': item.linhaReserva || '-',
      'ID Conferente': item.conferenteId || '-',
      'Nome Conferente': item.conferenteNome || '-',
      'Matrícula Conferente': item.conferenteMatricula || '-',
      'Turno Conferente': item.conferenteTurno || '-',
      'Nº Material': item.materialCode,
      'Descrição Material': item.materialDesc,
      'Nº Lote SAP': item.loteSAP,
      'Depósito': item.deposito,
      'Quantidade Atendida': item.quantidadeAtendida,
      'Unidade': item.unidadeMedida,
      'Conforme FEFO #1': item.foiFefo1 ? 'SIM' : 'NÃO',
      'Justificativa Desvio': item.justificativaDesvio || '-',
      'Status Controle': item.statusControle || 'Pendente',
      'Responsável Controle': item.usuarioControle || '-',
      'Data Controle': item.dataHoraControle
        ? new Date(item.dataHoraControle).toLocaleString('pt-BR')
        : '-',
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Controle_Baixas_Reservas');

    XLSX.writeFile(
      workbook,
      `SMART_FEFO_CONTROLE_BAIXAS_${new Date().toISOString().split('T')[0]}.xlsx`
    );
  };

  const handleStatusChange = (id: string, newStatus: StatusControle) => {
    if (onUpdateStatus) {
      onUpdateStatus(id, newStatus, activeUserName);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1920px] mx-auto p-4 sm:p-6 print:p-0">
      {/* Title Bar */}
      <div className="bg-slate-900 text-white p-5 rounded-xl border border-slate-800 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-blue-400" />
            <h2 className="text-lg font-black tracking-tight">Time de Controle de Baixas e Reservas</h2>
          </div>
          <p className="text-xs text-slate-300 mt-0.5">
            Acompanhamento em tempo real dos dados da <strong>Produção</strong>, dados do <strong>Conferente</strong> e controle de <strong>Baixas no SAP</strong>.
          </p>
        </div>

        {/* Export Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-4 py-2 rounded-lg shadow-sm transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar Excel (.XLSX)</span>
          </button>

          <button
            onClick={() => window.print()}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-extrabold text-xs px-4 py-2 rounded-lg border border-slate-700 transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Imprimir Relatório</span>
          </button>
        </div>
      </div>

      {/* Control Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 print:hidden">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] font-extrabold uppercase text-slate-400">Total Reservas</span>
          <div className="text-xl font-black text-slate-900 mt-1">{totalReservas}</div>
          <span className="text-[10px] text-slate-500 mt-0.5">Atendidas no Chão de Fábrica</span>
        </div>

        <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] font-extrabold uppercase text-amber-800 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Pendentes no SAP
          </span>
          <div className="text-xl font-black text-amber-900 mt-1">{pendentesCount}</div>
          <span className="text-[10px] text-amber-700 mt-0.5">Aguardando Baixa no SAP</span>
        </div>

        <div className="bg-blue-50 p-3.5 rounded-xl border border-blue-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] font-extrabold uppercase text-blue-800 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            Baixados no SAP
          </span>
          <div className="text-xl font-black text-blue-900 mt-1">{baixadosCount}</div>
          <span className="text-[10px] text-blue-700 mt-0.5">Movimentação Concluída</span>
        </div>

        <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] font-extrabold uppercase text-emerald-800 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Auditados OK
          </span>
          <div className="text-xl font-black text-emerald-900 mt-1">{auditadosCount}</div>
          <span className="text-[10px] text-emerald-700 mt-0.5">100% Verificados e FEFO OK</span>
        </div>

        <div className="bg-rose-50 p-3.5 rounded-xl border border-rose-200 shadow-xs flex flex-col justify-between col-span-2 md:col-span-1">
          <span className="text-[10px] font-extrabold uppercase text-rose-800 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            Divergências
          </span>
          <div className="text-xl font-black text-rose-900 mt-1">{divergentesCount}</div>
          <span className="text-[10px] text-rose-700 mt-0.5">Requer atenção do Controle</span>
        </div>
      </div>

      {/* Toolbar: Search + Status Filter */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs print:hidden">
        <div className="flex items-center gap-3 flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Pesquisar por Nº Reserva, Material, Lote, Conferente ou ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs font-semibold text-slate-900 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-600">Status do Controle:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 text-slate-800 font-bold p-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500"
          >
            <option value="TODOS">Todos os Status</option>
            <option value="Pendente">Apenas Pendentes</option>
            <option value="Baixado no SAP">Apenas Baixados no SAP</option>
            <option value="Auditado OK">Apenas Auditados OK</option>
            <option value="Divergente">Apenas Divergentes</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 bg-slate-900 text-white flex justify-between items-center">
          <h3 className="text-xs font-black uppercase tracking-wider flex items-center gap-2">
            <Factory className="w-4 h-4 text-blue-400" />
            Painel Unificado: Produção, Conferência e Time de Controle ({filteredHistory.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100 text-slate-800 font-extrabold uppercase text-[10px] border-b border-slate-300">
              <tr>
                <th className="p-3 bg-slate-200/70 border-r border-slate-300 text-blue-900">
                  1. Dados da Produção
                </th>
                <th className="p-3 bg-slate-100 border-r border-slate-300 text-slate-900">
                  2. Conferente Atendente
                </th>
                <th className="p-3 border-r border-slate-300 text-slate-900">
                  3. Material & Lote SAP
                </th>
                <th className="p-3 bg-slate-200/70 text-slate-900 text-center">
                  4. Time de Controle (Status Baixa)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-400">
                    Nenhuma reserva encontrada.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((item) => {
                  const status = item.statusControle || 'Pendente';
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      {/* 1. Dados da Produção */}
                      <td className="p-3 bg-slate-50/50 border-r border-slate-200 space-y-1">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-bold">Nº Reserva SAP:</span>
                          <div className="font-mono font-black text-sm text-blue-700">
                            {item.numeroReserva || 'S/N'}
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-bold">Linha / Destino:</span>
                          <div className="font-bold text-slate-800">{item.linhaReserva || 'Geral'}</div>
                        </div>
                        <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-200">
                          Data/Hora:{' '}
                          <span className="font-medium text-slate-700">
                            {new Date(item.dataHora).toLocaleDateString('pt-BR')}{' '}
                            {new Date(item.dataHora).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </td>

                      {/* 2. Conferente Atendente */}
                      <td className="p-3 border-r border-slate-200 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="bg-slate-200 font-mono font-black text-slate-900 text-[10px] px-1.5 py-0.5 rounded border border-slate-300">
                            {item.conferenteId || 'CONF-101'}
                          </span>
                          <span className="font-extrabold text-slate-900">{item.conferenteNome || item.usuarioNome}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          Matrícula: {item.conferenteMatricula || '102938'} | {item.conferenteTurno || 'Turno 1'}
                        </div>
                        <div className="text-[10px] capitalize text-blue-700 font-semibold">
                          Perfil: {item.usuarioRole}
                        </div>
                      </td>

                      {/* 3. Material & Lote SAP */}
                      <td className="p-3 border-r border-slate-200 space-y-1">
                        <div className="font-mono font-black text-slate-900 text-sm">{item.materialCode}</div>
                        <div className="font-medium text-slate-700 text-xs line-clamp-1">{item.materialDesc}</div>
                        <div className="flex items-center gap-3 pt-1 text-[11px]">
                          <span>
                            Lote: <strong className="font-mono text-slate-900">{item.loteSAP}</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Qtd:{' '}
                            <strong className="text-emerald-700 font-black">
                              {formatNumberBR(item.quantidadeAtendida, 0)} {item.unidadeMedida}
                            </strong>
                          </span>
                        </div>
                        <div>
                          {item.foiFefo1 ? (
                            <span className="bg-emerald-100 text-emerald-800 font-extrabold text-[10px] px-2 py-0.5 rounded border border-emerald-300">
                              FEFO #1 Conforme
                            </span>
                          ) : (
                            <span className="bg-amber-100 text-amber-900 font-bold text-[10px] px-2 py-0.5 rounded border border-amber-300">
                              Desvio: {item.justificativaDesvio || 'Não informado'}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 4. Time de Controle */}
                      <td className="p-3 bg-slate-50/50 space-y-2 text-center">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                            Status no SAP
                          </span>
                          <span
                            className={`inline-block text-xs font-black px-3 py-1 rounded-full border ${
                              status === 'Baixado no SAP'
                                ? 'bg-blue-100 text-blue-900 border-blue-300'
                                : status === 'Auditado OK'
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : status === 'Divergente'
                                ? 'bg-rose-100 text-rose-900 border-rose-300'
                                : 'bg-amber-100 text-amber-900 border-amber-300'
                            }`}
                          >
                            {status}
                          </span>
                        </div>

                        {/* Action buttons for Control Team */}
                        <div className="flex items-center justify-center gap-1.5 pt-1">
                          {status !== 'Baixado no SAP' && (
                            <button
                              onClick={() => handleStatusChange(item.id, 'Baixado no SAP')}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] px-2.5 py-1 rounded shadow-xs transition-all active:scale-95 cursor-pointer"
                              title="Marcar como baixado no SAP"
                            >
                              Dar Baixa SAP
                            </button>
                          )}

                          {status !== 'Auditado OK' && (
                            <button
                              onClick={() => handleStatusChange(item.id, 'Auditado OK')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-2.5 py-1 rounded shadow-xs transition-all active:scale-95 cursor-pointer"
                              title="Aprovar e auditar reserva"
                            >
                              Auditar OK
                            </button>
                          )}

                          {status !== 'Divergente' && (
                            <button
                              onClick={() => handleStatusChange(item.id, 'Divergente')}
                              className="bg-slate-200 hover:bg-rose-100 text-rose-800 font-bold text-[10px] px-2 py-1 rounded transition-all active:scale-95 cursor-pointer border border-slate-300"
                              title="Sinalizar divergência"
                            >
                              Divergência
                            </button>
                          )}
                        </div>

                        {item.usuarioControle && (
                          <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                            Atualizado por: <strong>{item.usuarioControle}</strong>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};


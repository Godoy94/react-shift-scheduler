import { describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../test/utils';
import { SEED_EMPLOYEES } from '../data/seed';
import { STORAGE_KEYS } from '../services/storage';

describe('Grade semanal', () => {
  it('exibe todos os colaboradores de exemplo e a cobertura', () => {
    renderApp('/');
    expect(screen.getByRole('heading', { name: 'Grade semanal de escalas' })).toBeInTheDocument();
    for (const emp of SEED_EMPLOYEES) {
      expect(screen.getByText(emp.name)).toBeInTheDocument();
    }
    expect(screen.getByRole('rowheader', { name: /Cobertura/ })).toBeInTheDocument();
  });

  it('mostra as violações propositais dos dados de exemplo', () => {
    renderApp('/');
    const issues = screen.getByRole('region', { name: 'Validação CLT e cobertura' });
    expect(within(issues).getAllByText('Interjornada').length).toBeGreaterThan(0);
    expect(within(issues).getAllByText('Indisponibilidade').length).toBeGreaterThan(0);
  });

  it('filtra por nome usando o parâmetro da URL', () => {
    renderApp('/?busca=gabriela');
    expect(screen.getByText('Gabriela Martins')).toBeInTheDocument();
    expect(screen.queryByText('Ana Beatriz Souza')).not.toBeInTheDocument();
  });

  it('filtra por departamento pela busca e atualiza a URL', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.selectOptions(screen.getByLabelText('Departamento'), 'Logística/Estoque');
    expect(screen.getByText('Henrique Oliveira')).toBeInTheDocument();
    expect(screen.queryByText('Diego Almeida')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Buscar colaborador'), 'isa');
    expect(screen.getByText('Isabela Nogueira')).toBeInTheDocument();
    expect(screen.queryByText('Henrique Oliveira')).not.toBeInTheDocument();
  });

  it('navega entre semanas', async () => {
    const user = userEvent.setup();
    renderApp('/');
    expect(screen.getByRole('button', { name: 'Semana atual' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Próxima semana' }));
    expect(screen.getByRole('button', { name: 'Semana atual' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Semana atual' }));
    expect(screen.getByRole('button', { name: 'Semana atual' })).toBeDisabled();
  });

  it('adiciona um turno pelo modal acessível por teclado', async () => {
    const user = userEvent.setup();
    renderApp('/?busca=camila');
    const cells = screen.getAllByRole('cell').filter((c) => c.classList.contains('day-cell'));
    const empty = cells.find((c) => c.textContent === '' || c.textContent === 'Indisponível');
    expect(empty).toBeDefined();
    empty!.focus();
    await user.keyboard('{Enter}');
    const dialog = await screen.findByRole('dialog', { name: 'Adicionar turno' });
    await user.selectOptions(within(dialog).getByLabelText('Tipo de turno'), 'tarde');
    await user.type(within(dialog).getByLabelText('Observações'), 'Cobertura extra');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.shifts) ?? '[]') as { notes?: string; type: string }[];
    expect(stored.some((s) => s.notes === 'Cobertura extra' && s.type === 'tarde')).toBe(true);
  });

  it('edita e exclui um turno existente', async () => {
    const user = userEvent.setup();
    renderApp('/?busca=ana beatriz');
    await user.click(screen.getAllByRole('button', { name: /Editar turno de Ana Beatriz Souza/ })[0]);
    const dialog = await screen.findByRole('dialog', { name: 'Editar turno' });
    await user.click(within(dialog).getByRole('button', { name: 'Excluir turno' }));
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar exclusão' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('valida horários iguais no modal', async () => {
    const user = userEvent.setup();
    renderApp('/?busca=camila');
    const cells = screen.getAllByRole('cell').filter((c) => c.classList.contains('day-cell'));
    await user.click(cells.find((c) => c.textContent === '' || c.textContent === 'Indisponível')!);
    const dialog = await screen.findByRole('dialog');
    const end = within(dialog).getByLabelText('Fim');
    await user.clear(end);
    await user.type(end, '06:00');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('diferente do início');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('limpa a semana após confirmação', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.click(screen.getByRole('button', { name: 'Limpar semana' }));
    const dialog = await screen.findByRole('dialog', { name: 'Limpar semana' });
    await user.click(within(dialog).getByRole('button', { name: 'Limpar semana' }));
    expect(screen.getByRole('button', { name: 'Limpar semana' })).toBeDisabled();
  });

  it('copia a escala da semana anterior para a próxima semana', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.click(screen.getByRole('button', { name: 'Próxima semana' }));
    expect(screen.getByRole('button', { name: 'Limpar semana' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Copiar semana anterior' }));
    expect(screen.getByRole('button', { name: 'Limpar semana' })).toBeEnabled();
  });

  it('exporta a escala em CSV', async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn(() => 'blob:mock');
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderApp('/');
    await user.click(screen.getByRole('button', { name: 'Exportar CSV' }));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    click.mockRestore();
  });
});

describe('Equipe', () => {
  it('lista a equipe e cadastra um novo colaborador', async () => {
    const user = userEvent.setup();
    renderApp('/equipe');
    expect(screen.getByRole('heading', { name: 'Equipe e disponibilidade' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '+ Novo colaborador' }));
    const dialog = await screen.findByRole('dialog', { name: 'Novo colaborador' });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(within(dialog).getByText(/nome completo/)).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Nome'), 'João Pedro Alves');
    await user.type(within(dialog).getByLabelText('Cargo'), 'Repositor');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Domingo' }));
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(screen.getByText('João Pedro Alves')).toBeInTheDocument();
  });

  it('edita um colaborador existente', async () => {
    const user = userEvent.setup();
    renderApp('/equipe');
    await user.click(screen.getByRole('button', { name: 'Editar Bruno Carvalho' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar colaborador' });
    const hours = within(dialog).getByLabelText('Carga semanal (h)');
    await user.clear(hours);
    await user.type(hours, '50');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(within(dialog).getByText(/entre 1 e 44/)).toBeInTheDocument();
    await user.clear(hours);
    await user.type(hours, '30');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    const row = screen.getByRole('row', { name: /Bruno Carvalho/ });
    expect(within(row).getByText('30 h')).toBeInTheDocument();
  });

  it('remove um colaborador com confirmação', async () => {
    const user = userEvent.setup();
    renderApp('/equipe');
    await user.click(screen.getByRole('button', { name: 'Remover Felipe Rocha' }));
    const dialog = await screen.findByRole('dialog', { name: 'Remover colaborador' });
    await user.click(within(dialog).getByRole('button', { name: 'Remover' }));
    expect(screen.queryByText('Felipe Rocha')).not.toBeInTheDocument();
  });
});

describe('Indicadores', () => {
  it('mostra os indicadores e alterna o agrupamento do gráfico', async () => {
    const user = userEvent.setup();
    renderApp('/indicadores');
    expect(screen.getByRole('heading', { name: 'Custo estimado da folha' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Horas planejadas por departamento' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Custo' }));
    expect(screen.getByRole('img', { name: 'Custo estimado por departamento' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Por dia' }));
    expect(screen.getByRole('img', { name: 'Horas planejadas por dia' })).toBeInTheDocument();
  });
});

describe('Tema e navegação', () => {
  it('alterna e persiste o modo escuro', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.click(screen.getByRole('button', { name: 'Ativar modo escuro' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(STORAGE_KEYS.theme)).toBe('dark');
    await user.click(screen.getByRole('button', { name: 'Ativar modo claro' }));
    expect(localStorage.getItem(STORAGE_KEYS.theme)).toBe('light');
  });

  it('navega entre as páginas pelo menu', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.click(screen.getByRole('link', { name: 'Equipe' }));
    expect(screen.getByRole('heading', { name: 'Equipe e disponibilidade' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Indicadores' }));
    expect(screen.getByRole('heading', { name: /Indicadores, custos/ })).toBeInTheDocument();
  });

  it('redireciona rotas desconhecidas para a escala', () => {
    renderApp('/nao-existe');
    expect(screen.getByRole('heading', { name: 'Grade semanal de escalas' })).toBeInTheDocument();
  });
});

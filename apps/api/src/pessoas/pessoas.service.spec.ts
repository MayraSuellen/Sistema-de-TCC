import { BadRequestException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { CriarPessoaDto } from './dto/criar-pessoa.dto';
import { PessoasRepository } from './pessoas.repository';
import { PessoasService } from './pessoas.service';

function criarRepo() {
  return {
    buscarPorEmail: jest.fn().mockResolvedValue(null),
    matriculaExiste: jest.fn().mockResolvedValue(false),
    criar: jest.fn().mockImplementation((dados) => Promise.resolve(dados)),
    buscarContato: jest
      .fn()
      .mockResolvedValue({ email: 'marina@flowtcc.dev', telefone: null }),
    atualizarTelefone: jest.fn().mockResolvedValue({}),
    atualizarSenha: jest.fn().mockResolvedValue({}),
  };
}

const ALUNO: CriarPessoaDto = {
  nome: ' Marina Souza ',
  email: ' Marina.Souza@FlowTCC.dev ',
  senha: 'Senha@1234',
  papel: 'ALUNO',
  matricula: '20260001',
  curso: 'Sistemas de Informacao',
  periodo: 8,
};

describe('PessoasService', () => {
  let repo: ReturnType<typeof criarRepo>;
  let service: PessoasService;

  beforeEach(() => {
    repo = criarRepo();
    service = new PessoasService(repo as unknown as PessoasRepository);
  });

  it('normaliza e-mail e nome e guarda a senha com hash', async () => {
    await service.criar(ALUNO);
    const dados = repo.criar.mock.calls[0][0];

    expect(dados.email).toBe('marina.souza@flowtcc.dev');
    expect(dados.nome).toBe('Marina Souza');
    expect(dados.senhaHash).not.toBe(ALUNO.senha);
    expect(await bcrypt.compare(ALUNO.senha, dados.senhaHash)).toBe(true);
    expect(dados.telefone).toBeNull();
    expect(dados.aluno).toEqual({
      matricula: '20260001',
      curso: 'Sistemas de Informacao',
      periodo: 8,
    });
  });

  it('guarda o telefone do aluno so com os digitos', async () => {
    await service.criar(
      Object.assign({}, ALUNO, { telefone: '+55 (27) 99999-8888' }),
    );
    expect(repo.criar.mock.calls[0][0].telefone).toBe('27999998888');
  });

  it('recusa telefone sem DDD', async () => {
    await expect(
      service.criar(Object.assign({}, ALUNO, { telefone: '99999-8888' })),
    ).rejects.toThrow(BadRequestException);
    expect(repo.criar).not.toHaveBeenCalled();
  });

  it('cria o perfil de coordenador com o departamento', async () => {
    await service.criar({
      nome: 'Ana Prado',
      email: 'ana@flowtcc.dev',
      senha: 'Senha@1234',
      papel: 'COORDENADOR',
      departamento: 'Sistemas de Informacao',
    });
    const dados = repo.criar.mock.calls[0][0];
    expect(dados.coordenador).toEqual({
      departamento: 'Sistemas de Informacao',
    });
  });

  it('aluno apaga o telefone mandando o campo vazio', async () => {
    await service.atualizarContato(7, { telefone: '  ' });
    expect(repo.atualizarTelefone).toHaveBeenCalledWith(7, null);
  });

  it('altera a senha guardando somente o hash', async () => {
    const senha = 'NovaSenha@123';
    await expect(service.atualizarSenha(7, senha)).resolves.toEqual({
      atualizado: true,
    });
    const hash = repo.atualizarSenha.mock.calls[0][1];
    expect(hash).not.toBe(senha);
    expect(await bcrypt.compare(senha, hash)).toBe(true);
  });

  it('recusa e-mail ja cadastrado', async () => {
    repo.buscarPorEmail.mockResolvedValue({ id: 1 });
    await expect(service.criar(ALUNO)).rejects.toThrow(ConflictException);
  });

  it('recusa matricula ja cadastrada', async () => {
    repo.matriculaExiste.mockResolvedValue(true);
    await expect(service.criar(ALUNO)).rejects.toThrow(
      'Matrícula já cadastrada',
    );
  });

  it('cria o perfil de avaliador com a instituicao', async () => {
    await service.criar({
      nome: 'Helena Lima',
      email: 'helena@flowtcc.dev',
      senha: 'Senha@1234',
      papel: 'AVALIADOR',
      areaAtuacao: 'ES',
      instituicao: 'UVV',
    });
    const dados = repo.criar.mock.calls[0][0];
    expect(dados.avaliador).toEqual({ areaAtuacao: 'ES', instituicao: 'UVV' });
    expect(dados.aluno).toBeUndefined();
  });
});

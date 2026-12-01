import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AtualizarSenhaDto } from './atualizar-senha.dto';
import { CriarPessoaDto } from './criar-pessoa.dto';

describe('regras de senha', () => {
  it.each([
    ['curta', 'Ab@123'],
    ['sem maiúscula', 'senha@123'],
    ['sem caractere especial', 'Senha1234'],
  ])('rejeita senha %s na troca', async (_caso, senha) => {
    const dto = plainToInstance(AtualizarSenhaDto, { senha });
    const erros = await validate(dto);

    expect(erros.some((erro) => erro.property === 'senha')).toBe(true);
  });

  it('aceita senha forte na troca e no cadastro', async () => {
    const senha = 'NovaSenha@123';
    const troca = plainToInstance(AtualizarSenhaDto, { senha });
    const cadastro = plainToInstance(CriarPessoaDto, { senha });

    await expect(validate(troca)).resolves.toHaveLength(0);
    await expect(
      validate(cadastro, { skipMissingProperties: true }),
    ).resolves.toHaveLength(0);
  });
});

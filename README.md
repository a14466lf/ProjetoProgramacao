# PersonaLock

Aplicação Node.js para criar perfis com informações públicas e privadas, usando uma validação facial simulada para revelar os dados protegidos.

## O que faz

- Cria perfis com nome, idade, cidade, email, função e biografia.
- Permite definir a visibilidade de cada campo como público ou privado.
- Usa a câmera do navegador para capturar uma foto do rosto.
- Compara a foto capturada com a imagem guardada no perfil para simular validação facial.
- Mostra os dados privados apenas depois de a validação ser considerada válida.

## Tecnologias

- Node.js
- Express
- HTML, CSS e JavaScript vanilla
- API da câmera do navegador (`getUserMedia`)

## Como executar

1. Instala as dependências:
   npm install
2. Inicia a aplicação:
   npm start
3. Acede a:
   http://localhost:3000

## Fluxo principal

1. Preenche os dados do perfil.
2. Liga a câmera e tira uma foto.
3. Envia o perfil para o servidor.
4. Ao clicar em "Validar rosto", a aplicação compara a foto atual com a imagem guardada e decide se desbloqueia os dados privados.

## Nota

A validação facial implementada é uma simulação simples baseada em comparação de pixels, não um sistema de reconhecimento facial real.

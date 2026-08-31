namespace Hypesoft.Domain.Entities;

// Paleta fechada em vez de cor livre (hex): com hex arbitrário, o usuário pode
// escolher um fundo que deixa o texto da tag ilegível, e não há como o domínio
// garantir contraste. Com um conjunto fixo, cada cor tem um par fundo/texto
// definido no front, já verificado.
//
// Violet é o primeiro valor de propósito: é o default do enum, então categorias
// gravadas antes deste campo existir são lidas como a cor da marca em vez de um
// valor inválido.
public enum CategoryColor
{
    Violet,
    Blue,
    Teal,
    Green,
    Amber,
    Orange,
    Rose,
    Slate,
}

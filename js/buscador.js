class Buscador {

    constructor() {
        const lupa = document.querySelector("search label img");
        const campo = document.querySelector("search input");

        lupa.addEventListener("click", this.buscar.bind(this));

        campo.addEventListener("keypress", function (evento) {
            if (evento.key === "Enter") {
                this.buscar();
            }
        }.bind(this));
    }

    buscar() {
        this.limpiar_busqueda();
        const resultados = [];
        const texto = document.querySelector("search input").value.trim();

        if (texto !== "") {
            // Escapa los caracteres especiales de las expresiones regulares: . * + ? ( ) [ ] etc.
            const texto_buscar = texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            // 1) Expresión regular: g = todas las apariciones, i = sin distinguir mayúsculas
            const regexp = new RegExp(texto_buscar, "gi");

            // 2) Recorrido de los nodos de texto del body
            const recorrido = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);

            // 3) Primer nodo
            let node = recorrido.nextNode();

            // 4) Se guardan los nodos que contienen el texto
            while (node !== null) {
                regexp.lastIndex = 0;
                if (regexp.test(node.textContent) &&
                    node.parentElement.closest("select, textarea") === null) {
                    resultados.push(node);
                }
                node = recorrido.nextNode();
            }

            // 5) Se resalta cada aparición con <mark>
            resultados.forEach(node => {
                const partes = node.textContent.split(new RegExp(`(${texto_buscar})`, "gi"));
                node.replaceWith(...partes.map((parte, indice) => {
                    if (indice % 2 === 0) return document.createTextNode(parte);
                    const marca = document.createElement("mark");
                    marca.textContent = parte;
                    return marca;
                }));
            });
        }
    }

    limpiar_busqueda() {
        document.querySelectorAll("mark").forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });

        document.querySelector("body").normalize();
    }
}

const buscador = new Buscador();
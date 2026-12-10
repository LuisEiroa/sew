class Noticias {

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.apiKey = "AEuVLioVHwuxJtSfTzGMdsc1QFEiKYkOPDkh99YL";
    }

    buscar() {
        const parametros = new URLSearchParams({
            api_token: this.apiKey,
            search: this.busqueda,
            language: "es,en"
        });

        return fetch(this.url + "?" + parametros.toString())
            .then(respuesta => {
                if (!respuesta.ok) {
                    throw new Error("HTTP " + respuesta.status);
                }
                return respuesta.json();
            })
            .then(datos => this.procesarInformacion(datos))
            .catch(error => console.error("No se han podido obtener las noticias: " + error));
    }

    procesarInformacion(datos) {
        this.noticias = datos.data.map(noticia => ({
            titular: noticia.title,
            entradilla: noticia.description || noticia.snippet || "",
            enlace: noticia.url,
            fuente: noticia.source,
            idioma: noticia.language
        }));

        this.mostrarNoticias();
    }

    mostrarNoticias() {
        const seccion = $("<section>");
        seccion.append($("<h3>").text("Noticias"));

        if (this.noticias.length === 0) {
            seccion.append($("<p>").text("No se han encontrado noticias."));
        }

        this.noticias.forEach(noticia => {
            const articulo = $("<article>").attr("lang", noticia.idioma);
            articulo.append($("<h4>").text(noticia.titular));
            articulo.append($("<p>").text(noticia.entradilla));
            articulo.append(
                $("<p>").append(
                    $("<a>").attr({ href: noticia.enlace, target: "_blank" })
                            .text("Leer la noticia completa en " + noticia.fuente)
                )
            );
            seccion.append(articulo);
        });

        $("main").append(seccion);
    }
}

const noticias = new Noticias('"La Vuelta" | "Vuelta a España" | "NSN Cycling"');
noticias.buscar();
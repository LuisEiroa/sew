class Carrusel {

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
    }

    getFotografias() {
        const flickrAPI = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";

        $.getJSON(flickrAPI, {
            tags: this.busqueda,
            tagmode: "any",
            format: "json"
        })
        .done(datos => {
            this.procesarJSONFotografias(datos);
        })
        .fail(() => {
            console.error("No se han podido obtener las fotografías de Flickr");
        });
    }

    procesarJSONFotografias(datos) {
        this.fotografias = [];

        for (const item of datos.items) {
            const url = item.media.m.replace("_m.", "_z.");

            const repetida = this.fotografias.some(foto => foto.url === url);
            if (!repetida) {
                this.fotografias.push({
                    url: url,
                    titulo: item.title
                });
            }

            if (this.fotografias.length === this.maximo + 1) {
                break;
            }
        }

        this.maximo = this.fotografias.length - 1;
        this.mostrarFotografias();
    }

    mostrarFotografias() {
        const foto = this.fotografias[this.actual];

        const articulo = $("<article>");
        const titulo = $("<h2>").text("Instantáneas de LaVuelta");
        this.imagen = $("<img>").attr({
            src: foto.url,
            alt: foto.titulo !== "" ? foto.titulo : "Fotografía de La Vuelta"
        });

        articulo.append(titulo, this.imagen);
        $("main > h2").after(articulo);

        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        if (this.actual < this.maximo) {
            this.actual++;
        } else {
            this.actual = 0;
        }

        const foto = this.fotografias[this.actual];
        this.imagen.attr({
            src: foto.url,
            alt: foto.titulo !== "" ? foto.titulo : "Fotografía de La Vuelta"
        });
    }
}

const carrusel = new Carrusel("lavuelta,vuelta2026");
carrusel.getFotografias();
class Etapa {

    constructor() {
        this.xml = null;
        this.datos = null;

        $("#archivoXML").on("change", evento => this.cargarArchivo(evento.target.files));
    }

    cargarArchivo(archivos) {
        const archivo = archivos[0];
        if (!archivo) {
            return;
        }

        if (!archivo.name.toLowerCase().endsWith(".xml")) {
            this.mostrarError("El archivo seleccionado no es un archivo XML.");
            return;
        }

        const lector = new FileReader();
        lector.onload = () => {
            this.xml = lector.result;
            this.procesarXML();
        };
        lector.onerror = () => {
            this.mostrarError("No se ha podido leer el archivo.");
        };
        lector.readAsText(archivo);
    }

    mostrarError(mensaje) {
        $("main > p.error").remove();
        $("#archivoXML").after($("<p>").addClass("error").text(mensaje));
    }

    procesarXML() {
        let documento;
        try {
            documento = $.parseXML(this.xml);
        } catch (error) {
            this.mostrarError("El archivo no contiene un XML válido.");
            return;
        }

        this.datos = $(documento).find("etapa").first();
        if (this.datos.length === 0) {
            this.mostrarError("El archivo no contiene la información de una etapa.");
            return;
        }

        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        const cargador = new CargadorKML("xml/etapa.kml");
        cargador.leerArchivoKML();

        this.limpiarSelector();
    }

    formatearFecha(fechaISO) {
        const [anio, mes, dia] = fechaISO.split("-");
        return dia + "/" + mes + "/" + anio;
    }

    valorConUnidad(etiqueta) {
        const elemento = this.datos.children(etiqueta);
        return elemento.text().trim() + " " + elemento.attr("unidad");
    }

    textoCoordenadas(lugar) {
        const coordenadas = this.datos.children(lugar).find("coordenadas");
        return "latitud " + coordenadas.find("latitud").text().trim() + "°, " +
               "longitud " + coordenadas.find("longitud").text().trim() + "°, " +
               "altitud " + coordenadas.find("altitud").text().trim() + " m";
    }

    nombreArchivo(ruta) {
        return ruta.split("/").pop().replace(/\.[^.]+$/, "");
    }

    actualizarTitulo() {
        const e = this.datos;
        $("main > h2").text(
            "Etapa " + e.attr("numeroEtapa") + ": " +
            e.attr("ciudadIn") + " a " + e.attr("ciudadFin") +
            " (" + this.formatearFecha(e.attr("fechaEtapa")) + ")"
        );
    }

    generarInformacionGeneral() {
        const e = this.datos;
        const seccion = $("<section>");
        seccion.append($("<h3>").text("Datos"));

        const lista = $("<ul>");
        lista.append($("<li>").text("Tipo de etapa: " + e.attr("tipoEtapa")));
        lista.append($("<li>").text("Longitud: " + this.valorConUnidad("longitudEtapa")));
        lista.append($("<li>").text("Desnivel: " + this.valorConUnidad("desnivel")));
        lista.append($("<li>").text("Tiempo del ganador: " + e.attr("tiempoGan")));
        lista.append($("<li>").text("Velocidad media del ganador: " + this.valorConUnidad("velMediaGan")));
        lista.append($("<li>").text("Salida (" + e.children("lugarSalida").attr("nombre") + "): " +
                                    this.textoCoordenadas("lugarSalida")));
        lista.append($("<li>").text("Meta (" + e.children("lugarMeta").attr("nombre") + "): " +
                                    this.textoCoordenadas("lugarMeta")));
        seccion.append(lista);

        seccion.append($("<h4>").text("Referencias"));
        const referencias = $("<ul>");
        e.find("referencias > referencia").each((indice, referencia) => {
            const url = $(referencia).text().trim();
            referencias.append(
                $("<li>").append($("<a>").attr({ href: url, target: "_blank" }).text(url))
            );
        });
        seccion.append(referencias);

        $("main").append(seccion);
    }

    generarClasificaciones() {
        const seccion = $("<section>");
        seccion.append($("<h3>").text("Clasificaciones"));

        const clasificaciones = [
            ["clasEtapa", "Clasificación de la etapa"],
            ["clasGeneral", "Clasificación general"],
            ["clasEquipo", "Clasificación general por equipos"]
        ];

        clasificaciones.forEach(([etiqueta, titulo]) => {
            seccion.append($("<h4>").text(titulo));
            const lista = $("<ol>");

            this.datos.children(etiqueta).children().each((indice, elemento) => {
                const c = $(elemento);
                let texto = c.attr("nombre");
                if (c.attr("equipo")) {
                    texto += " (" + c.attr("equipo") + ")";
                }
                texto += " – " + c.attr("tiempo");
                if (c.attr("diferencia") !== "00:00:00") {
                    texto += " (a " + c.attr("diferencia") + ")";
                }
                lista.append($("<li>").text(texto));
            });

            seccion.append(lista);
        });

        $("main").append(seccion);
    }

    generarMultimedia() {
        const e = this.datos;
        const seccion = $("<section>");
        seccion.append($("<h3>").text("Multimedia"));

        const fotos = e.find("galeriaFotos > foto");
        if (fotos.length > 0) {
            seccion.append($("<h4>").text("Fotografías"));
            fotos.each((indice, foto) => {
                const ruta = $(foto).text().trim();
                seccion.append($("<img>").attr({
                    src: ruta,
                    alt: "Fotografía de la etapa: " + this.nombreArchivo(ruta)
                }));
            });
        }

        const videos = e.find("galeriaVideos > video");
        if (videos.length > 0) {
            seccion.append($("<h4>").text("Vídeos"));
            videos.each((indice, video) => {
                seccion.append(
                    $("<video>").attr({ src: $(video).text().trim(), controls: true, preload: "metadata" })
                                .text("Tu navegador no puede reproducir este vídeo.")
                );
            });
        }

        const podcasts = e.find("galeriaPodcasts > podcast");
        if (podcasts.length > 0) {
            seccion.append($("<h4>").text("Podcasts"));
            podcasts.each((indice, podcast) => {
                seccion.append(
                    $("<audio>").attr({ src: $(podcast).text().trim(), controls: true, preload: "metadata" })
                                .text("Tu navegador no puede reproducir este audio.")
                );
            });
        }

        $("main").append(seccion);
    }

    generarAltimetria() {
        const seccion = $("<section>");
        seccion.append($("<h3>").text("Altimetría"));
        seccion.append($("<img>").attr({
            src: "xml/altimetria.svg",
            alt: "Gráfico de altimetría de la etapa " + this.datos.attr("numeroEtapa") +
                 ": " + this.datos.attr("nombreEtapa")
        }));
        $("main").append(seccion);
    }

    limpiarSelector() {
        $('label[for="archivoXML"]').remove();
        $("#archivoXML").remove();
        $("main > p.error").remove();
    }
}


class CargadorKML {

    constructor(ruta_kml) {
        this.ruta_kml = ruta_kml;
        this.xml = null;
        this.puntos_kml = [];
        this.salida = null;
        this.marcas = [];
        this.colorLinea = "#ff0000";
        this.grosorLinea = 4;
    }

    async leerArchivoKML() {
        try {
            const respuesta = await fetch(this.ruta_kml);
            if (!respuesta.ok) {
                throw new Error("HTTP " + respuesta.status);
            }
            this.xml = await respuesta.text();

            this.procesarArchivoKML();
            this.insertarCapaKML();
        } catch (error) {
            console.error("No se ha podido leer el archivo KML: " + error);
        }
    }

    /* Convierte un color KML (aabbggrr) a un color CSS (#rrggbb) */
    colorKMLaCSS(colorKML) {
        const c = colorKML.trim();
        return "#" + c.substring(6, 8) + c.substring(4, 6) + c.substring(2, 4);
    }

    /* Convierte el texto "lon,lat,alt" de un KML en [lat, lon] para Leaflet */
    leerCoordenadas(texto) {
        const [longitud, latitud] = texto.trim().split(",").map(Number);
        return [latitud, longitud];
    }

    procesarArchivoKML() {
        const documento = new DOMParser().parseFromString(this.xml, "application/xml");

        // Estilos del KML: color de los iconos y de la línea
        const estilos = {};
        for (const estilo of documento.getElementsByTagName("Style")) {
            const id = estilo.getAttribute("id");
            const icono = estilo.getElementsByTagName("IconStyle")[0];
            const linea = estilo.getElementsByTagName("LineStyle")[0];

            if (icono && icono.getElementsByTagName("color")[0]) {
                estilos[id] = this.colorKMLaCSS(icono.getElementsByTagName("color")[0].textContent);
            }
            if (linea && linea.getElementsByTagName("color")[0]) {
                this.colorLinea = this.colorKMLaCSS(linea.getElementsByTagName("color")[0].textContent);
                const grosor = linea.getElementsByTagName("width")[0];
                if (grosor) {
                    this.grosorLinea = Number(grosor.textContent);
                }
            }
        }

        // Marcas (puntos) y recorrido (línea)
        this.puntos_kml = [];
        this.marcas = [];
        for (const marca of documento.getElementsByTagName("Placemark")) {
            const nombre = marca.getElementsByTagName("name")[0]?.textContent ?? "";
            const descripcion = marca.getElementsByTagName("description")[0]?.textContent ?? "";
            const estilo = (marca.getElementsByTagName("styleUrl")[0]?.textContent ?? "").replace("#", "");

            const linea = marca.getElementsByTagName("LineString")[0];
            const punto = marca.getElementsByTagName("Point")[0];

            if (linea) {
                linea.getElementsByTagName("coordinates")[0].textContent.trim().split(/\s+/)
                     .forEach(tupla => this.puntos_kml.push(this.leerCoordenadas(tupla)));
            } else if (punto) {
                this.marcas.push({
                    nombre: nombre,
                    descripcion: descripcion,
                    color: estilos[estilo] ?? "#ff0000",
                    posicion: this.leerCoordenadas(punto.getElementsByTagName("coordinates")[0].textContent)
                });
            }
        }

        // Si el KML no tuviera línea, el recorrido une los puntos en orden
        if (this.puntos_kml.length === 0) {
            this.puntos_kml = this.marcas.map(marca => marca.posicion);
        }

        this.salida = this.puntos_kml[0];
    }

    insertarCapaKML() {
        $("main").append($("<h3>").text("Mapa dinámico"));
        const contenedor = $("<div>");
        $("main").append(contenedor);

        const mapa = L.map(contenedor[0]);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(mapa);

        // Recorrido de la etapa con el color y el grosor del KML
        L.polyline(this.puntos_kml, { color: this.colorLinea, weight: this.grosorLinea }).addTo(mapa);

        // Puntos del KML con sus colores: salida y meta en rojo, puertos en verde,
        // sprints en azul y puntos de paso en amarillo
        this.marcas.forEach(marca => {
            const contenido = document.createElement("p");
            const titulo = document.createElement("strong");
            titulo.textContent = marca.nombre;
            contenido.append(titulo, document.createElement("br"), marca.descripcion);

            L.circleMarker(marca.posicion, {
                radius: 7,
                color: "#000000",
                weight: 1,
                fillColor: marca.color,
                fillOpacity: 1
            }).addTo(mapa).bindPopup(contenido);
        });

        // Marcador en el punto de salida
        L.marker(this.salida, { alt: "Salida de la etapa" })
         .addTo(mapa)
         .bindPopup("Salida de la etapa");

        // Centrado en la salida, con el zoom necesario para que se vea todo el recorrido
        const [latitudSalida, longitudSalida] = this.salida;
        let distanciaLatitud = 0;
        let distanciaLongitud = 0;
        this.puntos_kml.forEach(([latitud, longitud]) => {
            distanciaLatitud = Math.max(distanciaLatitud, Math.abs(latitud - latitudSalida));
            distanciaLongitud = Math.max(distanciaLongitud, Math.abs(longitud - longitudSalida));
        });
        const limites = L.latLngBounds(
            [latitudSalida - distanciaLatitud, longitudSalida - distanciaLongitud],
            [latitudSalida + distanciaLatitud, longitudSalida + distanciaLongitud]
        );
        mapa.setView(this.salida, mapa.getBoundsZoom(limites));
    }
}


const etapa = new Etapa();
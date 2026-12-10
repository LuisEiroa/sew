class Ciudad{
    nombre;
    pais;
    gentilicio;
    poblacion;
    coordenadas;

    constructor(nombre,pais,gentilicio){
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;

    }

    rellenarAtributos(){
        this.poblacion = 37500;
        this.coordenadas = {
            latitud: 38.5124, 
            longitud: -0.2321,
            altitud: 6
        };
    }

    getCiudad(){
        return this.nombre;
    }

    getPais(){
        return this.pais;
    }

    getInformacionSecundaria(){
        return "<ul>" +
                   "<li>Gentilicio: " + this.gentilicio + "</li>" +
                   "<li>Población: " + this.poblacion + " habitantes</li>" +
               "</ul>";
    }

    escribeCoordenadas(){
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas: latitud " + this.coordenadas.latitud +
        ", longitud " + this.coordenadas.longitud + ", altitud " + this.coordenadas.altitud + " m";
        document.querySelector("section").appendChild(parrafo);
    }

    getMeteorologia() {
        $.ajax({
            dataType: "xml",
            url: "https://api.openweathermap.org/data/2.5/weather",
            method: "GET",
            data: {
                lat: this.coordenadas.latitud,
                lon: this.coordenadas.longitud,
                appid: "1f16df991b28ef9ba8f30e4ba932b46f",
                mode: "xml",
                units: "metric",
                lang: "es"
            },
            success: datos => {
                this.procesarXML(datos);
            },
            error: () => {
                console.error("No se ha podido obtener la información meteorológica");
            }
        });
    }

    procesarXML(datos) {
        const xml = $(datos);

        const salida = xml.find("city sun").attr("rise");
        const puesta = xml.find("city sun").attr("set");
        const formatoHora = { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" };

        this.meteorologia = {
            temperatura: xml.find("temperature").attr("value"),
            sensacion: xml.find("feels_like").attr("value"),
            humedad: xml.find("humidity").attr("value"),
            presion: xml.find("pressure").attr("value"),
            velocidadViento: xml.find("wind speed").attr("value"),
            direccionViento: xml.find("wind direction").attr("code"),
            gradosViento: xml.find("wind direction").attr("value"),
            salidaSol: new Date(salida + "Z").toLocaleTimeString("es-ES", formatoHora),
            puestaSol: new Date(puesta + "Z").toLocaleTimeString("es-ES", formatoHora),
            icono: xml.find("weather").attr("icon"),
            descripcion: xml.find("weather").attr("value")
        };
        this.mostrarMeteorologia();
    }

    mostrarMeteorologia() {
        const m = this.meteorologia;
        const hoy = new Date().toLocaleDateString("es-ES", {
            day: "2-digit", month: "2-digit", year: "numeric"
        });

        const seccion = $("<section>");
        const titulo = $("<h3>").text("El tiempo meteorológico hoy (" + hoy + ")");
        const icono = $("<img>").attr({
            src: "https://openweathermap.org/img/wn/" + m.icono + "@2x.png",
            alt: m.descripcion,
            width: 100,
            height: 100
        });

        const lista = $("<ul>");
        lista.append($("<li>").text("Temperatura: " + m.temperatura + " °C"));
        lista.append($("<li>").text("Sensación térmica: " + m.sensacion + " °C"));
        lista.append($("<li>").text("Humedad: " + m.humedad + " %"));
        lista.append($("<li>").text("Presión atmosférica: " + m.presion + " hPa"));
        lista.append($("<li>").text("Viento: " + m.velocidadViento + " m/s, dirección " +
                                    m.direccionViento + " (" + m.gradosViento + "°)"));
        lista.append($("<li>").text("Salida del sol: " + m.salidaSol));
        lista.append($("<li>").text("Puesta del sol: " + m.puestaSol));

        seccion.append(titulo, icono, lista);
        $("main").append(seccion);
    }
}

const ciudad = new Ciudad("Villajoyosa", "España", "jonense/jonensea");
ciudad.rellenarAtributos();

const seccion = document.createElement("section");

const titulo = document.createElement("h3");
titulo.textContent = ciudad.getCiudad() + " (" + ciudad.getPais() + ")";
seccion.appendChild(titulo);

seccion.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());

document.querySelector("h2").insertAdjacentElement("afterend", seccion);

ciudad.escribeCoordenadas();
ciudad.getMeteorologia();
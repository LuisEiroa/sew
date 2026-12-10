class Ciclista {

    constructor(dorsal, nombre, apellidos, fechaNacimiento, nacionalidad, nacionalidadCodigo) {
        this.dorsal = dorsal;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fechaNacimiento = fechaNacimiento;
        this.nacionalidad = nacionalidad;
        this.nacionalidadCodigo = nacionalidadCodigo;
    }

    getNombreCompleto() {
        return this.nombre + " – " + this.apellidos;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return this.fechaNacimiento + ", " + this.nacionalidad;
    }
}
class Equipo{
    nombre;
    codigoUCI;
    pais;
    director;
    categoria;
    direccionWeb;

    constructor(nombre, codigoUCI, pais){
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.alineacion = [];
    }

    rellenarAtributos() {
        this.director = "GUERRERO CELAYA Oscar";
        this.categoria = "UCI WorldTeam";
        this.paginaWeb = "https://www.lavuelta.es/es/equipo/NSN/nsn-cycling-team";
    }

    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    getPais(){
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>" +
                   "<li>Director: " + this.director + "</li>" +
                   "<li>Categoría: " + this.categoria + "</li>" +
               "</ul>";
    }

    getPaginaWeb() {
        const parrafo = document.createElement("p");
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.textContent = "Ficha del equipo en la web oficial de La Vuelta";
        parrafo.appendChild(enlace);
        document.querySelector("section").appendChild(parrafo);
    }

    async leerEquipo() {
        try {
            const respuesta = await fetch("js/lavuelta.json");
            const datos = await respuesta.json();

            const miEquipo = datos.equipos.find(equipo => equipo.codigo_uci === this.codigoUCI);

            this.alinearCiclistas(miEquipo.corredores);
        } catch (error) {
            console.error("Error al leer el fichero lavuelta.json: " + error);
        }
    }
    alinearCiclistas(corredores) {
        corredores.forEach(corredor => {
            const ciclista = new Ciclista(
                corredor.dorsal,
                corredor.nombre,
                corredor.apellidos,
                corredor.fecha_nacimiento,
                corredor.nacionalidad,
                corredor.nacionalidad_codigo
            );
            this.alineacion.push(ciclista);
        });
    }
    mostrarAlineacion() {
        const seccion = document.querySelector("main > section:last-of-type");

        const ordenados = [...this.alineacion].sort((a, b) => a.getDorsal() - b.getDorsal());

        ordenados.forEach(ciclista => {
            const ficha =
                "<article>" +
                    "<h4>" + ciclista.getNombreCompleto() + "</h4>" +
                    "<img src=\"multimedia/ciclista-generico.png\" alt=\"Icono genérico de un ciclista\" width=\"128\" height=\"128\" />" +
                    "<p>Dorsal " + ciclista.getDorsal() + "</p>" +
                    "<p>" + ciclista.getInformacionAdicional() + "</p>" +
                "</article>";

            seccion.insertAdjacentHTML("beforeend", ficha);
        });
    }

}

const equipo = new Equipo("NSN Cycling Team", "NSN", "Suiza");
equipo.rellenarAtributos();

const seccion = document.createElement("section");

const titulo = document.createElement("h3");
titulo.textContent = equipo.datosBasicos() + " - " + equipo.getPais();
seccion.appendChild(titulo);

seccion.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());

document.querySelector("h2").insertAdjacentElement("afterend", seccion);

equipo.getPaginaWeb();
equipo.leerEquipo().then(() => equipo.mostrarAlineacion());
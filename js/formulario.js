class Formulario {

    constructor() {
        const boton = document.querySelector('main form button[type="submit"]');
        boton.addEventListener("click", evento => this.analizar(evento));
    }

    analizar(event) {
        event.preventDefault();

        const form = event.target.closest("form");
        this.form = form;
        if (!form.reportValidity()) {
            return;
        }

        this.puntuacion = 0;

        // Preguntas que no puntúan: se guardan para el mensaje final
        this.dureza = form.querySelector('input[name="dureza"]').value;
        this.descripcion = form.querySelector('textarea[name="descripcion"]').value;
        this.usuario = form.querySelector('input[name="nombre"]').value;

        // 1. Número de la etapa
        if (form.querySelector('input[name="numero-etapa"]').value === "9") {
            this.puntuacion++;
        }

        // 2. Fecha
        if (form.querySelector('input[name="fecha"]').value === "2026-08-30") {
            this.puntuacion++;
        }

        // 3. Salida
        if (form.querySelector('select[name="salida"]').value === "villajoyosa") {
            this.puntuacion++;
        }

        // 4. Llegada
        if (form.querySelector('select[name="llegada"]').value === "alto-de-aitana") {
            this.puntuacion++;
        }

        // 5. Tipo de etapa
        const tipo = form.querySelector('input[name="tipo"]:checked');
        if (tipo !== null && tipo.value === "montana") {
            this.puntuacion++;
        }

        // 6. Hitos: deben estar marcados exactamente los correctos
        const hitosCorrectos = ["puerto", "sprint-intermedio"];
        const hitosMarcados = [...form.querySelectorAll('input[name="hitos"]:checked')]
                                  .map(casilla => casilla.value);
        if (hitosMarcados.length === hitosCorrectos.length &&
            hitosCorrectos.every(hito => hitosMarcados.includes(hito))) {
            this.puntuacion++;
        }

        // 7. Longitud
        if (parseFloat(form.querySelector('input[name="longitud"]').value) === 187.4) {
            this.puntuacion++;
        }

        // 8. Desnivel
        if (parseInt(form.querySelector('input[name="desnivel"]').value) === 5166) {
            this.puntuacion++;
        }

        this.calificar();
    }

    calificar() {
        if (this.resultado) {
            this.resultado.remove();
        }

        this.resultado = document.createElement("p");
        this.resultado.textContent = this.usuario + " has obtenido " + this.puntuacion +
            " puntos, la dureza que has asignado a la etapa es " + this.dureza +
            " y tu descripción " + this.descripcion;

        this.form.insertAdjacentElement("afterend", this.resultado);
    }
}

const formulario = new Formulario();
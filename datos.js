/* =========================================================
   DATOS DE LA TIENDA  (edita SOLO este archivo para cambiar
   productos, precios, stock y datos de contacto)
========================================================= */

const CONFIG = {
    tienda: "Librería Prensa Católica",

    // Datos de contacto (si los dejas vacíos, el pie de página muestra el texto de ejemplo)
    direccion: "Calle 36 #12-21 Centro Bucaramanga",          // ej: "Calle 5 # 4-20, Popayán"          // ej: "602 8240000"
    correo: "olgarcs07@gmail.com",             // ej: "contacto@tudominio.com"  (a este correo llega el formulario de ayuda)
    whatsapp: "https://wa.me/qr/A33LVC4KJ3X4O",           // solo números con indicativo, ej: "573001234567"
    facebook: "https://www.facebook.com/religiosasdelacomunicacionsocial?rdid=jc4mKIpx7UZ4Zbi6&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F19orkBVAa9%2F#",           // URL completa
    instagram: "https://www.instagram.com/religiosas_com.social?bqrl=MWc0MTgxaTRrcms0NA%3D%3D",          // URL completa

    // Formulario de ayuda: para que los mensajes LLEGUEN a tu correo sin servidor,
    // crea un formulario gratis en https://formspree.io y pega aquí su URL
    // (ej: "https://formspree.io/f/xxxxxxxx"). Si lo dejas vacío, se abre el correo del visitante.
    formEndpoint: "",

    costoEnvio: 0           // en pesos. 0 = el envío se coordina con la tienda
};

/* Banners del carrusel de la página de inicio */
const BANNERS = [
    { src: "imagenes/banner1.png", alt: "Una religiosa organiza los estantes de la Librería Prensa Católica" },
    { src: "imagenes/banner2.png", alt: "Productos y artículos religiosos de la Librería Prensa Católica" }
];

/* Catálogo. Los precios y descripciones son de EJEMPLO: cámbialos por los reales. */
const PRODUCTOS = [
    {
        id: "pilar-sagrada-familia",
        nombre: "Pilar Sagrada Familia",
        precio: 95000,
        stock: 3,
        categoria: "Imágenes y figuras",
        imagen: "imagenes/SagradaFamilia.jpeg",
        descripcion: "Pila para agua bendita de pared con la imagen de la Sagrada Familia con gancho, de poliresina de 20cm.",
        etiquetas: ["pila", "benditera", "agua bendita", "hogar", "familia", "jesus maria jose", "pared"]
    },
    {
        id: "cristo-de-pared",
        nombre: "Cristo de pared",
        precio: 220000,
        stock: 10,
        categoria: "Crucifijos",
        imagen: "imagenes/Cristo.jpeg",
        descripcion: "Crucifijo de pared con la imagen de Cristo crucificado y cruz de color oscuro.",
        etiquetas: ["crucifijo", "cruz", "jesus", "crucificado", "pared"]
    },
    {
        id: "biblia-infantil",
        nombre: "Biblia infantil",
        precio: 50000,
        stock: 12,
        categoria: "Biblias y libros",
        imagen: "imagenes/BibliaInfantil.jpeg",
        descripcion: "«La Biblia para el Pequeñín»: relatos bíblicos ilustrados a todo color para que los niños conozcan la Palabra de Dios.",
        etiquetas: ["biblia", "ninos", "infantil", "libro", "pequeno", "relatos"]
    },
    {
        id: "divino-nino",
        nombre: "Divino Niño",
        precio: 25000,
        stock: 8,
        categoria: "Imágenes y figuras",
        imagen: "imagenes/DivinoNino.jpeg",
        descripcion: "Imagen del Divino Niño Jesús con los brazos abiertos, ideal para el hogar o el negocio.",
        etiquetas: ["nino jesus", "jesus", "figura", "imagen", "hogar"]
    },
    {
        id: "sagrado-manto",
        nombre: "El Sagrado Manto",
        precio: 7000,
        stock: 25,
        categoria: "Biblias y libros",
        imagen: "imagenes/SagradoManto.jpeg",
        descripcion: "Librito de oración «El Sagrado Manto en honor a San José».",
        etiquetas: ["san jose", "oracion", "novena", "libro", "devocion"]
    },
    {
        id: "escapulario-de-cuero",
        nombre: "Escapulario de cuero",
        precio: 6000,
        stock: 20,
        categoria: "Escapularios y medallas",
        imagen: "imagenes/EscapularioCuero.jpeg",
        descripcion: "Escapulario de cuero con las imágenes del Sagrado Corazón de Jesús y de la Virgen.",
        etiquetas: ["escapulario", "cuero", "sagrado corazon", "virgen", "carmen", "devocion"]
    },
    {
        id: "medalla-milagrosa",
        nombre: "Medalla Milagrosa",
        precio: 30000,
        stock: 6,
        categoria: "Imágenes y figuras",
        imagen: "imagenes/Milagrosa.jpeg",
        descripcion: "Imagen de la Virgen de la Medalla Milagrosa, con las manos extendidas derramando sus gracias.",
        etiquetas: ["virgen", "maria", "milagrosa", "figura", "imagen", "madre"]
    },
    {
        id: "martin-caballero",
        nombre: "Martín Caballero",
        precio: 330000,
        stock: 4,
        categoria: "Imágenes y figuras",
        imagen: "imagenes/Caballero.jpeg",
        descripcion: "Figura de San Martín Caballero sobre base de madera, compartiendo su capa con el necesitado.",
        etiquetas: ["san martin", "santo", "caballo", "figura", "imagen", "caridad"]
    }
];

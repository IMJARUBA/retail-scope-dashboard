// Catálogos de los giros de la demo. Todo es ficticio.
// Para un giro nuevo: agrega su entrada en CATALOGOS y su registro en lib/giros.ts.

// Una ciudad principal por cada estado de México (32 estados):
// [ciudad, estado, latitud, longitud, peso de ventas, zona comercial (solo para repartir vendedores)]
export const CIUDADES = [
  ["Ciudad de México", "Ciudad de México", 19.4326, -99.1332, 10, "Centro"],
  ["Toluca", "Estado de México", 19.2826, -99.6557, 4.2, "Centro"],
  ["Puebla", "Puebla", 19.0414, -98.2063, 3.2, "Centro"],
  ["Querétaro", "Querétaro", 20.5888, -100.3899, 3, "Centro"],
  ["Pachuca", "Hidalgo", 20.1011, -98.7591, 1.3, "Centro"],
  ["Cuernavaca", "Morelos", 18.9242, -99.2216, 1.4, "Centro"],
  ["Tlaxcala", "Tlaxcala", 19.3139, -98.2404, 0.9, "Centro"],
  ["Guadalajara", "Jalisco", 20.6597, -103.3496, 6, "Occidente"],
  ["León", "Guanajuato", 21.125, -101.686, 3, "Occidente"],
  ["Morelia", "Michoacán", 19.7006, -101.1844, 1.8, "Occidente"],
  ["Aguascalientes", "Aguascalientes", 21.8853, -102.2916, 1.5, "Occidente"],
  ["Colima", "Colima", 19.2433, -103.7247, 0.8, "Occidente"],
  ["Tepic", "Nayarit", 21.5039, -104.8946, 1, "Occidente"],
  ["Zacatecas", "Zacatecas", 22.7709, -102.5832, 1, "Occidente"],
  ["Monterrey", "Nuevo León", 25.6866, -100.3161, 6.5, "Norte"],
  ["Saltillo", "Coahuila", 25.4232, -100.9924, 1.8, "Norte"],
  ["Chihuahua", "Chihuahua", 28.6353, -106.0889, 2.4, "Norte"],
  ["San Luis Potosí", "San Luis Potosí", 22.1565, -100.9855, 1.8, "Norte"],
  ["Durango", "Durango", 24.0277, -104.6532, 1.1, "Norte"],
  ["Tampico", "Tamaulipas", 22.2331, -97.8611, 1.9, "Norte"],
  ["Tijuana", "Baja California", 32.5149, -117.0382, 3.6, "Noroeste"],
  ["Hermosillo", "Sonora", 29.0729, -110.9559, 2, "Noroeste"],
  ["Culiacán", "Sinaloa", 24.8091, -107.394, 2, "Noroeste"],
  ["La Paz", "Baja California Sur", 24.1426, -110.3128, 0.9, "Noroeste"],
  ["Mérida", "Yucatán", 20.9674, -89.5926, 3, "Sureste"],
  ["Cancún", "Quintana Roo", 21.1619, -86.8515, 2.6, "Sureste"],
  ["Campeche", "Campeche", 19.8301, -90.5349, 0.9, "Sureste"],
  ["Veracruz", "Veracruz", 19.1738, -96.1342, 2.4, "Golfo"],
  ["Villahermosa", "Tabasco", 17.9892, -92.9475, 1.8, "Golfo"],
  ["Oaxaca", "Oaxaca", 17.0732, -96.7266, 1.4, "Sur"],
  ["Tuxtla Gutiérrez", "Chiapas", 16.7528, -93.1152, 1.3, "Sur"],
  ["Acapulco", "Guerrero", 16.8531, -99.8237, 1.2, "Sur"],
];

export const NOMBRES = [
  "Alejandra Ruiz", "Carlos Mendoza", "Fernanda Torres", "Luis Herrera", "Mariana Soto",
  "Jorge Castillo", "Paola Vargas", "Ricardo Navarro", "Daniela Ortega", "Andrés Salinas",
  "Valeria Campos", "Héctor Domínguez", "Sofía Aguilar", "Miguel Ángel Rojas", "Karla Estrada",
  "Emilio Fuentes", "Natalia Peña", "Gustavo Ibarra", "Renata Cruz", "Iván Maldonado",
];

export const APELLIDOS = [
  "García", "Hernández", "López", "Martínez", "González", "Pérez", "Rodríguez", "Sánchez",
  "Ramírez", "Flores", "Gómez", "Díaz", "Reyes", "Morales", "Jiménez", "Vázquez",
];

export const NOMBRES_PILA = [
  "Ana", "Luis", "María", "José", "Laura", "Pedro", "Elena", "Diego", "Rosa", "Pablo",
  "Lucía", "Sergio", "Carmen", "Raúl", "Julia", "Mario", "Claudia", "Óscar", "Irene", "Tomás",
];

// Cada categoría: [nombre, margen %, [[producto, precio]...]]
export const CATALOGOS = {
  retail: {
    tiendaPrefijo: "Sucursal",
    distribuidores: [
      ["Sucursales Propias", "Cadena propia", 2.5],
      ["Distribuidora del Norte", "Distribuidor", 4.5],
      ["Comercializadora del Bajío", "Distribuidor", 4.5],
      ["Abastos del Centro", "Mayoreo", 3.5],
      ["Autoservicios Regionales", "Autoservicio", 3],
      ["Tienda en Línea", "Digital", 2],
    ],
    categorias: [
      ["Bebidas", 28, [["Agua purificada 1.5 L", 18], ["Refresco de cola 2 L", 38], ["Jugo de naranja 1 L", 42], ["Bebida isotónica", 24], ["Cerveza 6 pack", 135]]],
      ["Botanas y snacks", 34, [["Papas fritas 170 g", 38], ["Cacahuates 200 g", 32], ["Galletas surtidas", 45], ["Barra de cereal", 22], ["Palomitas", 28]]],
      ["Abarrotes", 24, [["Arroz 1 kg", 32], ["Frijol 900 g", 44], ["Aceite vegetal 1 L", 52], ["Pasta para sopa", 12], ["Azúcar 2 kg", 58]]],
      ["Cuidado del hogar", 32, [["Detergente 3 kg", 125], ["Limpiador multiusos", 48], ["Suavizante 2 L", 68], ["Papel higiénico 12 rollos", 98], ["Jabón para trastes", 36]]],
      ["Cuidado personal", 40, [["Shampoo 750 ml", 95], ["Jabón de tocador", 18], ["Pasta dental", 48], ["Desodorante", 62], ["Toallas femeninas", 54]]],
      ["Lácteos y refrigerados", 26, [["Leche entera 1 L", 28], ["Yogur natural", 24], ["Queso panela", 68], ["Crema 450 ml", 42], ["Mantequilla", 46]]],
    ],
    // Pico en diciembre y ligera alza en verano
    estacion: (m) => [0.92, 0.9, 0.95, 0.98, 1.0, 1.02, 1.05, 1.0, 1.0, 1.0, 1.08, 1.3][m],
    segmentos: ["Mayorista", "Minorista", "Autoservicio", "Cliente final"],
    ticket: 1.2,
  },
  farmacia: {
    tiendaPrefijo: "Farmacia",
    distribuidores: [
      ["Farmacias Propias", "Cadena propia", 2.5],
      ["Franquicias Norte", "Franquicia", 4.5],
      ["Franquicias Centro", "Franquicia", 4.5],
      ["Convenios Empresariales", "Convenio", 3.5],
      ["Mayoristas Regionales", "Mayoreo", 3],
      ["Venta en Línea", "Digital", 2],
    ],
    categorias: [
      ["Medicamentos de patente", 22, [["Antibiótico 500 mg", 280], ["Antihipertensivo 50 mg", 210], ["Antidiabético 850 mg", 190], ["Antiinflamatorio 400 mg", 160], ["Protector gástrico", 175]]],
      ["Genéricos", 38, [["Paracetamol 500 mg", 45], ["Ibuprofeno 400 mg", 68], ["Loratadina 10 mg", 52], ["Omeprazol 20 mg", 85], ["Metformina 850 mg", 72]]],
      ["Cuidado personal", 42, [["Shampoo anticaspa", 98], ["Crema hidratante", 135], ["Protector solar FPS 50", 245], ["Desodorante", 62], ["Pasta dental", 48]]],
      ["Vitaminas y suplementos", 48, [["Vitamina C 1 g", 150], ["Multivitamínico", 320], ["Omega 3", 380], ["Colágeno", 450], ["Magnesio", 210]]],
      ["Bebé y maternidad", 30, [["Pañales etapa 3", 310], ["Fórmula infantil", 395], ["Toallitas húmedas", 85], ["Crema para pañal", 120]]],
      ["Dispositivos médicos", 35, [["Termómetro digital", 260], ["Tensiómetro", 890], ["Glucómetro", 640], ["Pulsioxímetro", 520]]],
    ],
    // Pico en invierno (gripe) y ligero repunte en verano
    estacion: (m) => [1.2, 1.15, 1.0, 0.95, 0.9, 0.9, 0.95, 0.95, 1.0, 1.05, 1.1, 1.25][m],
    segmentos: ["Frecuente", "Ocasional", "Crónico", "Convenio"],
    ticket: 1,
  },
  ferreteria: {
    tiendaPrefijo: "Ferretería",
    distribuidores: [
      ["Sucursales Propias", "Cadena propia", 2],
      ["Distribuidores Zona Norte", "Distribuidor", 5],
      ["Distribuidores Zona Sur", "Distribuidor", 5],
      ["Constructoras Aliadas", "Proyecto", 3.5],
      ["Contratistas Independientes", "Mayoreo", 4],
      ["Pedidos en Línea", "Digital", 2],
    ],
    categorias: [
      ["Herramientas manuales", 40, [["Martillo de acero", 185], ["Juego de desarmadores", 320], ["Pinzas de presión", 240], ["Llave ajustable", 210], ["Flexómetro 8 m", 130]]],
      ["Herramientas eléctricas", 28, [["Taladro inalámbrico", 1850], ["Esmeriladora angular", 1290], ["Sierra circular", 2350], ["Lijadora orbital", 1150]]],
      ["Pinturas y acabados", 33, [["Pintura vinílica 19 L", 1450], ["Esmalte 4 L", 780], ["Impermeabilizante 19 L", 1980], ["Rodillo y charola", 160], ["Thinner 1 L", 85]]],
      ["Plomería", 38, [["Tubo PVC 4 in", 210], ["Llave mezcladora", 690], ["Tinaco 1100 L", 2900], ["Válvula esfera", 120], ["Cinta teflón", 18]]],
      ["Electricidad", 36, [["Cable calibre 12 (100 m)", 980], ["Apagador sencillo", 42], ["Contacto doble", 55], ["Centro de carga", 520], ["Foco LED 9 W", 38]]],
      ["Construcción", 20, [["Cemento 50 kg", 235], ["Varilla 3/8", 165], ["Block de concreto", 17], ["Cal 25 kg", 110], ["Mortero 40 kg", 145]]],
    ],
    // Más actividad en primavera y cierre de año
    estacion: (m) => [0.9, 0.95, 1.1, 1.15, 1.1, 0.95, 0.9, 0.95, 1.0, 1.05, 1.0, 1.1][m],
    segmentos: ["Hogar", "Contratista", "Constructora", "Mayorista"],
    ticket: 1.6,
  },
  moda: {
    tiendaPrefijo: "Boutique",
    distribuidores: [
      ["Tiendas Propias", "Cadena propia", 3],
      ["Tiendas en Centros Comerciales", "Franquicia", 5],
      ["Departamentales", "Mayoreo", 6],
      ["Outlet", "Cadena propia", 2.5],
      ["Marketplace", "Digital", 4],
      ["Tienda en Línea", "Digital", 2],
    ],
    categorias: [
      ["Ropa de mujer", 55, [["Vestido casual", 790], ["Blusa de algodón", 420], ["Jeans corte alto", 890], ["Chamarra ligera", 1290], ["Falda midi", 560]]],
      ["Ropa de hombre", 52, [["Camisa oxford", 650], ["Pantalón chino", 790], ["Playera básica", 280], ["Sudadera", 690], ["Saco casual", 1590]]],
      ["Calzado", 48, [["Tenis urbanos", 1190], ["Botín de piel", 1490], ["Sandalia", 590], ["Zapato formal", 1390]]],
      ["Accesorios", 62, [["Bolso de mano", 890], ["Cinturón de piel", 390], ["Lentes de sol", 650], ["Bufanda", 320], ["Cartera", 450]]],
      ["Ropa deportiva", 50, [["Leggings deportivos", 520], ["Short de entrenamiento", 380], ["Top deportivo", 340], ["Playera técnica", 420]]],
      ["Infantil", 45, [["Conjunto infantil", 480], ["Pijama", 290], ["Tenis escolares", 690], ["Uniforme escolar", 540]]],
    ],
    // Pico en Buen Fin (nov), diciembre y regreso a clases (ago)
    estacion: (m) => [0.8, 0.85, 0.95, 0.95, 1.0, 0.9, 0.95, 1.2, 0.95, 0.95, 1.45, 1.55][m],
    segmentos: ["VIP", "Frecuente", "Nuevo", "Ocasional"],
    ticket: 1.3,
  },
};

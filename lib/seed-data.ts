// ============================================================
// Contenido de ejemplo realista para MiTurno.
// Todos los negocios son FICTICIOS. Al desplegar, el desarrollador puede
// editarlos o eliminarlos desde su panel (#/desarrollador).
// Los días con turnos de cada negocio NO van aquí: ensure-seed los genera
// dinámicamente (fechas futuras) para que los calendarios de ejemplo se vean
// con días verdes al abrir la app por primera vez.
// ============================================================

const CDN = 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt'

export const IMG = {
  peluqueria: [`${CDN}/f9626b53b1e9.jpg`],
  barberia: [`${CDN}/1a22c974e113.jpg`, `${CDN}/965d43a3c1f8.jpg`],
  unas: [`${CDN}/8bdb03dfa193.jpg`],
  bienestar: [`${CDN}/57e030dd07d1.jpg`],
  tatuajes: [`${CDN}/2766fbb65092.jpg`],
  veterinaria: [`${CDN}/45622c15b6b8.jpg`, `${CDN}/648ac110d6b4.jpg`],
}

// Datos de contacto del desarrollador (los dueños de negocio lo contactan
// por estos canales para solicitar su acceso). Telegram va sin la @.
export const DEVELOPER = {
  email: 'minegocitoCuba@gmail.com',
  phone: '+53 56098552',
  telegram: 'jasonmh03',
}

export const SETTINGS: Record<string, string> = {
  siteName: 'MiTurno',
  tagline: 'Agenda turnos con los mejores negocios de tu zona',
  taglineEn: 'Book appointments with the best businesses in your area',
  contactEmail: DEVELOPER.email,
  contactPhone: DEVELOPER.phone,
  telegram: DEVELOPER.telegram,
}

// Categorías de negocios que atienden por turnos (citas)
export const CATEGORIES = [
  { slug: 'estetica', name: 'Estética & Peluquería', nameEn: 'Beauty & Hair', icon: 'Sparkles', sortOrder: 1 },
  { slug: 'barberia', name: 'Barberías', nameEn: 'Barbershops', icon: 'Scissors', sortOrder: 2 },
  { slug: 'unas', name: 'Uñas & Manicura', nameEn: 'Nails & Manicure', icon: 'Gem', sortOrder: 3 },
  { slug: 'bienestar', name: 'Spa & Bienestar', nameEn: 'Spa & Wellness', icon: 'HeartPulse', sortOrder: 4 },
  { slug: 'tatuajes', name: 'Tatuajes & Piercings', nameEn: 'Tattoos & Piercings', icon: 'PenTool', sortOrder: 5 },
  { slug: 'veterinaria', name: 'Veterinarias & Mascotas', nameEn: 'Veterinary & Pets', icon: 'PawPrint', sortOrder: 6 },
  { slug: 'fotografia', name: 'Fotografía', nameEn: 'Photography', icon: 'Camera', sortOrder: 7 },
  { slug: 'clases', name: 'Clases & Tutorías', nameEn: 'Lessons & Tutoring', icon: 'GraduationCap', sortOrder: 8 },
]

// Provincias y municipios de Cuba (15 provincias + Isla de la Juventud,
// 168 municipios según la división oficial vigente desde 2011).
export type SeedMunicipality = { slug: string; name: string; sortOrder: number }
export type SeedProvince = {
  slug: string; name: string; nameEn: string; sortOrder: number
  municipalities: SeedMunicipality[]
}

export const PROVINCES: SeedProvince[] = [
  {
    slug: 'pinar-del-rio', name: 'Pinar del Río', nameEn: 'Pinar del Río', sortOrder: 1,
    municipalities: [
      { slug: 'consolacion-del-sur', name: 'Consolación del Sur', sortOrder: 1 },
      { slug: 'guane', name: 'Guane', sortOrder: 2 },
      { slug: 'la-palma', name: 'La Palma', sortOrder: 3 },
      { slug: 'los-palacios', name: 'Los Palacios', sortOrder: 4 },
      { slug: 'mantua', name: 'Mantua', sortOrder: 5 },
      { slug: 'minas-de-matahambre', name: 'Minas de Matahambre', sortOrder: 6 },
      { slug: 'pinar-del-rio', name: 'Pinar del Río', sortOrder: 7 },
      { slug: 'san-juan-y-martinez', name: 'San Juan y Martínez', sortOrder: 8 },
      { slug: 'san-luis', name: 'San Luis', sortOrder: 9 },
      { slug: 'sandino', name: 'Sandino', sortOrder: 10 },
      { slug: 'vinales', name: 'Viñales', sortOrder: 11 },
    ],
  },
  {
    slug: 'artemisa', name: 'Artemisa', nameEn: 'Artemisa', sortOrder: 2,
    municipalities: [
      { slug: 'alquizar', name: 'Alquízar', sortOrder: 1 },
      { slug: 'artemisa', name: 'Artemisa', sortOrder: 2 },
      { slug: 'bahia-honda', name: 'Bahía Honda', sortOrder: 3 },
      { slug: 'bauta', name: 'Bauta', sortOrder: 4 },
      { slug: 'caimito', name: 'Caimito', sortOrder: 5 },
      { slug: 'candelaria', name: 'Candelaria', sortOrder: 6 },
      { slug: 'guanajay', name: 'Guanajay', sortOrder: 7 },
      { slug: 'guira-de-melena', name: 'Güira de Melena', sortOrder: 8 },
      { slug: 'mariel', name: 'Mariel', sortOrder: 9 },
      { slug: 'san-antonio-de-los-banos', name: 'San Antonio de los Baños', sortOrder: 10 },
      { slug: 'san-cristobal', name: 'San Cristóbal', sortOrder: 11 },
    ],
  },
  {
    slug: 'la-habana', name: 'La Habana', nameEn: 'Havana', sortOrder: 3,
    municipalities: [
      { slug: 'arroyo-naranjo', name: 'Arroyo Naranjo', sortOrder: 1 },
      { slug: 'boyeros', name: 'Boyeros', sortOrder: 2 },
      { slug: 'centro-habana', name: 'Centro Habana', sortOrder: 3 },
      { slug: 'cerro', name: 'Cerro', sortOrder: 4 },
      { slug: 'cotorro', name: 'Cotorro', sortOrder: 5 },
      { slug: 'diez-de-octubre', name: 'Diez de Octubre', sortOrder: 6 },
      { slug: 'guanabacoa', name: 'Guanabacoa', sortOrder: 7 },
      { slug: 'la-habana-del-este', name: 'La Habana del Este', sortOrder: 8 },
      { slug: 'la-habana-vieja', name: 'La Habana Vieja', sortOrder: 9 },
      { slug: 'la-lisa', name: 'La Lisa', sortOrder: 10 },
      { slug: 'marianao', name: 'Marianao', sortOrder: 11 },
      { slug: 'playa', name: 'Playa', sortOrder: 12 },
      { slug: 'plaza-de-la-revolucion', name: 'Plaza de la Revolución', sortOrder: 13 },
      { slug: 'regla', name: 'Regla', sortOrder: 14 },
      { slug: 'san-miguel-del-padron', name: 'San Miguel del Padrón', sortOrder: 15 },
    ],
  },
  {
    slug: 'mayabeque', name: 'Mayabeque', nameEn: 'Mayabeque', sortOrder: 4,
    municipalities: [
      { slug: 'batabano', name: 'Batabanó', sortOrder: 1 },
      { slug: 'bejucal', name: 'Bejucal', sortOrder: 2 },
      { slug: 'guines', name: 'Güines', sortOrder: 3 },
      { slug: 'jaruco', name: 'Jaruco', sortOrder: 4 },
      { slug: 'madruga', name: 'Madruga', sortOrder: 5 },
      { slug: 'melena-del-sur', name: 'Melena del Sur', sortOrder: 6 },
      { slug: 'nueva-paz', name: 'Nueva Paz', sortOrder: 7 },
      { slug: 'quivican', name: 'Quivicán', sortOrder: 8 },
      { slug: 'san-jose-de-las-lajas', name: 'San José de las Lajas', sortOrder: 9 },
      { slug: 'san-nicolas', name: 'San Nicolás', sortOrder: 10 },
      { slug: 'santa-cruz-del-norte', name: 'Santa Cruz del Norte', sortOrder: 11 },
    ],
  },
  {
    slug: 'matanzas', name: 'Matanzas', nameEn: 'Matanzas', sortOrder: 5,
    municipalities: [
      { slug: 'calimete', name: 'Calimete', sortOrder: 1 },
      { slug: 'cardenas', name: 'Cárdenas', sortOrder: 2 },
      { slug: 'cienaga-de-zapata', name: 'Ciénaga de Zapata', sortOrder: 3 },
      { slug: 'colon', name: 'Colón', sortOrder: 4 },
      { slug: 'jaguey-grande', name: 'Jagüey Grande', sortOrder: 5 },
      { slug: 'jovellanos', name: 'Jovellanos', sortOrder: 6 },
      { slug: 'limonar', name: 'Limonar', sortOrder: 7 },
      { slug: 'los-arabos', name: 'Los Arabos', sortOrder: 8 },
      { slug: 'marti', name: 'Martí', sortOrder: 9 },
      { slug: 'matanzas', name: 'Matanzas', sortOrder: 10 },
      { slug: 'pedro-betancourt', name: 'Pedro Betancourt', sortOrder: 11 },
      { slug: 'perico', name: 'Perico', sortOrder: 12 },
      { slug: 'union-de-reyes', name: 'Unión de Reyes', sortOrder: 13 },
    ],
  },
  {
    slug: 'cienfuegos', name: 'Cienfuegos', nameEn: 'Cienfuegos', sortOrder: 6,
    municipalities: [
      { slug: 'abreus', name: 'Abreus', sortOrder: 1 },
      { slug: 'aguada-de-pasajeros', name: 'Aguada de Pasajeros', sortOrder: 2 },
      { slug: 'cienfuegos', name: 'Cienfuegos', sortOrder: 3 },
      { slug: 'cruces', name: 'Cruces', sortOrder: 4 },
      { slug: 'cumanayagua', name: 'Cumanayagua', sortOrder: 5 },
      { slug: 'lajas', name: 'Lajas', sortOrder: 6 },
      { slug: 'palmira', name: 'Palmira', sortOrder: 7 },
      { slug: 'rodas', name: 'Rodas', sortOrder: 8 },
    ],
  },
  {
    slug: 'villa-clara', name: 'Villa Clara', nameEn: 'Villa Clara', sortOrder: 7,
    municipalities: [
      { slug: 'caibarien', name: 'Caibarién', sortOrder: 1 },
      { slug: 'camajuani', name: 'Camajuaní', sortOrder: 2 },
      { slug: 'cifuentes', name: 'Cifuentes', sortOrder: 3 },
      { slug: 'corralillo', name: 'Corralillo', sortOrder: 4 },
      { slug: 'encrucijada', name: 'Encrucijada', sortOrder: 5 },
      { slug: 'manicaragua', name: 'Manicaragua', sortOrder: 6 },
      { slug: 'placetas', name: 'Placetas', sortOrder: 7 },
      { slug: 'quemado-de-guines', name: 'Quemado de Güines', sortOrder: 8 },
      { slug: 'ranchuelo', name: 'Ranchuelo', sortOrder: 9 },
      { slug: 'san-juan-de-los-remedios', name: 'San Juan de los Remedios', sortOrder: 10 },
      { slug: 'sagua-la-grande', name: 'Sagua la Grande', sortOrder: 11 },
      { slug: 'santa-clara', name: 'Santa Clara', sortOrder: 12 },
      { slug: 'santo-domingo', name: 'Santo Domingo', sortOrder: 13 },
    ],
  },
  {
    slug: 'sancti-spiritus', name: 'Sancti Spíritus', nameEn: 'Sancti Spíritus', sortOrder: 8,
    municipalities: [
      { slug: 'cabaiguan', name: 'Cabaiguán', sortOrder: 1 },
      { slug: 'fomento', name: 'Fomento', sortOrder: 2 },
      { slug: 'jatibonico', name: 'Jatibonico', sortOrder: 3 },
      { slug: 'la-sierpe', name: 'La Sierpe', sortOrder: 4 },
      { slug: 'sancti-spiritus', name: 'Sancti Spíritus', sortOrder: 5 },
      { slug: 'taguasco', name: 'Taguasco', sortOrder: 6 },
      { slug: 'trinidad', name: 'Trinidad', sortOrder: 7 },
      { slug: 'yaguajay', name: 'Yaguajay', sortOrder: 8 },
    ],
  },
  {
    slug: 'ciego-de-avila', name: 'Ciego de Ávila', nameEn: 'Ciego de Ávila', sortOrder: 9,
    municipalities: [
      { slug: 'baragua', name: 'Baraguá', sortOrder: 1 },
      { slug: 'bolivia', name: 'Bolivia', sortOrder: 2 },
      { slug: 'chambas', name: 'Chambas', sortOrder: 3 },
      { slug: 'ciego-de-avila', name: 'Ciego de Ávila', sortOrder: 4 },
      { slug: 'ciro-redondo', name: 'Ciro Redondo', sortOrder: 5 },
      { slug: 'florencia', name: 'Florencia', sortOrder: 6 },
      { slug: 'majagua', name: 'Majagua', sortOrder: 7 },
      { slug: 'moron', name: 'Morón', sortOrder: 8 },
      { slug: 'primero-de-enero', name: 'Primero de Enero', sortOrder: 9 },
      { slug: 'venezuela', name: 'Venezuela', sortOrder: 10 },
    ],
  },
  {
    slug: 'camaguey', name: 'Camagüey', nameEn: 'Camagüey', sortOrder: 10,
    municipalities: [
      { slug: 'camaguey', name: 'Camagüey', sortOrder: 1 },
      { slug: 'carlos-manuel-de-cespedes', name: 'Carlos Manuel de Céspedes', sortOrder: 2 },
      { slug: 'esmeralda', name: 'Esmeralda', sortOrder: 3 },
      { slug: 'florida', name: 'Florida', sortOrder: 4 },
      { slug: 'guaimaro', name: 'Guáimaro', sortOrder: 5 },
      { slug: 'jimaguayu', name: 'Jimaguayú', sortOrder: 6 },
      { slug: 'minas', name: 'Minas', sortOrder: 7 },
      { slug: 'najasa', name: 'Najasa', sortOrder: 8 },
      { slug: 'nuevitas', name: 'Nuevitas', sortOrder: 9 },
      { slug: 'santa-cruz-del-sur', name: 'Santa Cruz del Sur', sortOrder: 10 },
      { slug: 'sibanicu', name: 'Sibanicú', sortOrder: 11 },
      { slug: 'sierra-de-cubitas', name: 'Sierra de Cubitas', sortOrder: 12 },
      { slug: 'vertientes', name: 'Vertientes', sortOrder: 13 },
    ],
  },
  {
    slug: 'las-tunas', name: 'Las Tunas', nameEn: 'Las Tunas', sortOrder: 11,
    municipalities: [
      { slug: 'amancio', name: 'Amancio', sortOrder: 1 },
      { slug: 'colombia', name: 'Colombia', sortOrder: 2 },
      { slug: 'jesus-menendez', name: 'Jesús Menéndez', sortOrder: 3 },
      { slug: 'jobabo', name: 'Jobabo', sortOrder: 4 },
      { slug: 'las-tunas', name: 'Las Tunas', sortOrder: 5 },
      { slug: 'majibacoa', name: 'Majibacoa', sortOrder: 6 },
      { slug: 'manati', name: 'Manatí', sortOrder: 7 },
      { slug: 'puerto-padre', name: 'Puerto Padre', sortOrder: 8 },
    ],
  },
  {
    slug: 'holguin', name: 'Holguín', nameEn: 'Holguín', sortOrder: 12,
    municipalities: [
      { slug: 'antilla', name: 'Antilla', sortOrder: 1 },
      { slug: 'baguanos', name: 'Báguanos', sortOrder: 2 },
      { slug: 'banes', name: 'Banes', sortOrder: 3 },
      { slug: 'cacocum', name: 'Cacocum', sortOrder: 4 },
      { slug: 'calixto-garcia', name: 'Calixto García', sortOrder: 5 },
      { slug: 'cueto', name: 'Cueto', sortOrder: 6 },
      { slug: 'frank-pais', name: 'Frank País', sortOrder: 7 },
      { slug: 'gibara', name: 'Gibara', sortOrder: 8 },
      { slug: 'holguin', name: 'Holguín', sortOrder: 9 },
      { slug: 'mayari', name: 'Mayarí', sortOrder: 10 },
      { slug: 'moa', name: 'Moa', sortOrder: 11 },
      { slug: 'rafael-freyre', name: 'Rafael Freyre', sortOrder: 12 },
      { slug: 'sagua-de-tanamo', name: 'Sagua de Tánamo', sortOrder: 13 },
      { slug: 'urbano-noris', name: 'Urbano Noris', sortOrder: 14 },
    ],
  },
  {
    slug: 'granma', name: 'Granma', nameEn: 'Granma', sortOrder: 13,
    municipalities: [
      { slug: 'bartolome-maso', name: 'Bartolomé Masó', sortOrder: 1 },
      { slug: 'bayamo', name: 'Bayamo', sortOrder: 2 },
      { slug: 'buey-arriba', name: 'Buey Arriba', sortOrder: 3 },
      { slug: 'campechuela', name: 'Campechuela', sortOrder: 4 },
      { slug: 'cauto-cristo', name: 'Cauto Cristo', sortOrder: 5 },
      { slug: 'guisa', name: 'Guisa', sortOrder: 6 },
      { slug: 'jiguani', name: 'Jiguaní', sortOrder: 7 },
      { slug: 'manzanillo', name: 'Manzanillo', sortOrder: 8 },
      { slug: 'media-luna', name: 'Media Luna', sortOrder: 9 },
      { slug: 'niquero', name: 'Niquero', sortOrder: 10 },
      { slug: 'pilon', name: 'Pilón', sortOrder: 11 },
      { slug: 'rio-cauto', name: 'Río Cauto', sortOrder: 12 },
      { slug: 'yara', name: 'Yara', sortOrder: 13 },
    ],
  },
  {
    slug: 'santiago-de-cuba', name: 'Santiago de Cuba', nameEn: 'Santiago de Cuba', sortOrder: 14,
    municipalities: [
      { slug: 'contramaestre', name: 'Contramaestre', sortOrder: 1 },
      { slug: 'guama', name: 'Guamá', sortOrder: 2 },
      { slug: 'julio-antonio-mella', name: 'Julio Antonio Mella', sortOrder: 3 },
      { slug: 'palma-soriano', name: 'Palma Soriano', sortOrder: 4 },
      { slug: 'san-luis-santiago-de-cuba', name: 'San Luis', sortOrder: 5 },
      { slug: 'santiago-de-cuba', name: 'Santiago de Cuba', sortOrder: 6 },
      { slug: 'segundo-frente', name: 'Segundo Frente', sortOrder: 7 },
      { slug: 'songo-la-maya', name: 'Songo la Maya', sortOrder: 8 },
      { slug: 'tercer-frente', name: 'Tercer Frente', sortOrder: 9 },
    ],
  },
  {
    slug: 'guantanamo', name: 'Guantánamo', nameEn: 'Guantánamo', sortOrder: 15,
    municipalities: [
      { slug: 'baracoa', name: 'Baracoa', sortOrder: 1 },
      { slug: 'caimanera', name: 'Caimanera', sortOrder: 2 },
      { slug: 'el-salvador', name: 'El Salvador', sortOrder: 3 },
      { slug: 'guantanamo', name: 'Guantánamo', sortOrder: 4 },
      { slug: 'imias', name: 'Imías', sortOrder: 5 },
      { slug: 'maisi', name: 'Maisí', sortOrder: 6 },
      { slug: 'manuel-tames', name: 'Manuel Tames', sortOrder: 7 },
      { slug: 'niceto-perez', name: 'Niceto Pérez', sortOrder: 8 },
      { slug: 'san-antonio-del-sur', name: 'San Antonio del Sur', sortOrder: 9 },
      { slug: 'yateras', name: 'Yateras', sortOrder: 10 },
    ],
  },
  {
    slug: 'isla-de-la-juventud', name: 'Isla de la Juventud', nameEn: 'Isle of Youth', sortOrder: 16,
    municipalities: [
      { slug: 'isla-de-la-juventud', name: 'Isla de la Juventud', sortOrder: 1 },
    ],
  },
]

type SeedBusiness = {
  slug: string; name: string; nameEn?: string; description: string; descriptionEn?: string
  category: string; municipality: string; address?: string; phone?: string; whatsapp?: string
  hours?: string; cover: string; rating: number; featured?: boolean; delivery?: boolean
}

export const BUSINESSES: SeedBusiness[] = [
  {
    slug: 'estetica-belleza-de-cristal', name: 'Estética Belleza de Cristal', nameEn: 'Belleza de Cristal Beauty Salon',
    description: 'Corte, color y tratamientos capilares con productos de primera. Atendemos solo con cita para que nadie espere: elige tu día en el calendario y confirma por WhatsApp.',
    descriptionEn: 'Haircuts, color and hair treatments with top products. Appointments only so nobody waits: pick your day on the calendar and confirm via WhatsApp.',
    category: 'estetica', municipality: 'centro-habana',
    address: 'Calle San Lázaro #64, entre Consulado y Águila', phone: '+53 5 512 3344', whatsapp: '5355123344',
    hours: 'Lun-Sáb 9:00-18:00', cover: IMG.peluqueria[0], rating: 4.9, featured: true,
  },
  {
    slug: 'nails-studio-habana', name: 'Nails Studio Habana', nameEn: 'Nails Studio Habana',
    description: 'Manicura, pedicura, uñas esculpidas y nail art personalizado. Turnos de 45 minutos, una clienta por turno: reserva tu día y hora en el calendario.',
    descriptionEn: 'Manicure, pedicure, sculpted nails and custom nail art. 45-minute slots, one client per slot: book your day and time on the calendar.',
    category: 'unas', municipality: 'plaza-de-la-revolucion',
    address: 'Calle 23 #156, entre L y M', phone: '+53 5 445 9080', whatsapp: '5354459080',
    hours: 'Lun-Sáb 10:00-19:00', cover: IMG.unas[0], rating: 4.8, featured: true,
  },
  {
    slug: 'barberia-el-naval', name: 'Barbería El Naval', nameEn: 'El Naval Barbershop',
    description: 'Cortes clásicos y modernos, afeitado a navaja y arreglos de barba. Ambiente de barrio y horarios por turno para que llegues y pases directo a la silla.',
    descriptionEn: 'Classic and modern cuts, straight razor shaves and beard trims. Neighborhood vibe and slot schedules so you walk straight to the chair.',
    category: 'barberia', municipality: 'diez-de-octubre',
    address: 'Calzada de Diez de Octubre #201', phone: '+53 5 301 7788', whatsapp: '5353017788',
    hours: 'Mar-Dom 9:00-19:00', cover: IMG.barberia[0], rating: 4.7,
  },
  {
    slug: 'spa-relajate', name: 'Spa Relájate', nameEn: 'Relájate Spa',
    description: 'Masajes descontracturantes, faciales y rituales de relajación con cita previa. Sesiones de 60 minutos en un espacio tranquilo en Playa.',
    descriptionEn: 'Deep-tissue massages, facials and relaxation rituals by appointment. 60-minute sessions in a calm space in Playa.',
    category: 'bienestar', municipality: 'playa',
    address: 'Calle 42 #503, entre 5ta y 7ma', phone: '+53 5 288 1543', whatsapp: '5352881543',
    hours: 'Lun-Dom 10:00-20:00', cover: IMG.bienestar[0], rating: 4.6,
  },
  {
    slug: 'tinta-y-piel-estudio', name: 'Tinta & Piel Estudio', nameEn: 'Tinta & Piel Studio',
    description: 'Tatuajes personalizados y piercings con material estéril y diseño propio. Consulta de diseño sin costo; el session se agenda por turno.',
    descriptionEn: 'Custom tattoos and piercings with sterile equipment and original designs. Free design consultation; each session is booked by appointment.',
    category: 'tatuajes', municipality: 'plaza-de-la-revolucion',
    address: 'Calle 17 #802, entre 12 y 14, Vedado', phone: '+53 5 611 2290', whatsapp: '5356112290',
    hours: 'Mar-Sáb 11:00-19:00', cover: IMG.tatuajes[0], rating: 4.5,
  },
  {
    slug: 'veterinaria-amigos-peludos', name: 'Veterinaria Amigos Peludos', nameEn: 'Furry Friends Veterinary Clinic',
    description: 'Consulta veterinaria, vacunación y estética de mascotas con turnos programados. Así tu peludito no espera ni un minuto en la sala.',
    descriptionEn: 'Veterinary checkups, vaccinations and pet grooming with scheduled appointments. Your furry friend will not wait a single minute.',
    category: 'veterinaria', municipality: 'arroyo-naranjo',
    address: 'Calle 1ra #98, Reparto Mantilla', phone: '+53 5 234 6617', whatsapp: '5352346617',
    hours: 'Lun-Sáb 8:00-17:00', cover: IMG.veterinaria[0], rating: 4.8,
  },
]

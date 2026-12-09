// Spanish: stages, plan categories, services, staff, marketing, news events, hardware notes, client types and the tutorial.
// Format: see js/core/i18n.js.
addLang('es', 'Español', {
  exact: {
    // stages
    'Reseller': 'Revendedor', 'Rented Dedicated': 'Dedicados alquilados', 'Colocation': 'Colocation', 'Datacenter Operator': 'Operador de datacenter', 'Tier 2 Carrier': 'Carrier de Tier 2',
    'Resell RAM from an upstream host. Thin margins.': 'Revende RAM de un proveedor. Márgenes ajustados.',
    'Register the company, payment processor and contracts. Rent whole dedicated machines. Leave the upstream marketplace: your own domain and website.':
      'Registra la empresa, la pasarela de pago y los contratos. Alquila máquinas dedicadas enteras. Deja el marketplace del proveedor: tu propio dominio y web.',
    'Insurance, colo contracts and spares. Build your own servers, rent racks, pay for power.': 'Seguros, contratos de colo y repuestos. Monta tus propios servidores, alquila racks, paga la electricidad.',
    'Permits and engineering team. Build your own facilities, top-tier CPUs, in-house scrubbing.': 'Permisos y equipo de ingeniería. Construye tus propios datacenters, CPUs de gama alta, limpieza DDoS propia.',
    'Your own network and customers to match. Sell IP transit from your locations to ISPs and other hosts.': 'Tu propia red y clientes a la altura. Vende tránsito IP desde tus ubicaciones a ISPs y otros hosts.',
    'Account manager': 'Gestor de cuentas', 'Signs every contract offer in your Inbox that meets all its requirements, at the listed price. Offers with anything missing stay there for you.':
      'Firma todas las ofertas de contrato de tu Buzón que cumplen todos los requisitos, al precio indicado. Las ofertas a las que les falte algo se quedan ahí para ti.',
    // plan categories (Bedrock and Premium read the same in Spanish)
    'Budget': 'Económico', 'Standard': 'Estándar', 'Modded': 'Con mods', 'Networks': 'Redes',
    'HDD, or CPU score under 75': 'HDD, o puntuación CPU por debajo de 75', 'SSD + CPU score 75+, below Premium': 'SSD + puntuación CPU 75+, por debajo de Premium',
    'Any hardware': 'Cualquier hardware', 'SSD + CPU score 90+': 'SSD + puntuación CPU 90+', 'NVMe + CPU score 95+': 'NVMe + puntuación CPU 95+', 'NVMe server with 128 GB+': 'Servidor NVMe con 128 GB+',
    // website tiers, marketing, staff
    'No website': 'Sin web', 'Basic landing page (freelancer)': 'Landing básica (freelance)', 'Shop + billing system': 'Tienda + sistema de facturación',
    'Full brand site + status page (agency)': 'Web de marca completa + página de estado (agencia)', 'Forum ads': 'Anuncios en foros', 'Server list bids': 'Pujas en listas de servidores',
    'Discord partnerships': 'Alianzas en Discord', 'YouTuber sponsors': 'Patrocinios de YouTubers', 'Search ads': 'Anuncios en buscadores',
    'Support agents (remote)': 'Agentes de soporte (remotos)', 'Sysadmins': 'Sysadmins', 'Network engineers': 'Ingenieros de red', 'Sales & community': 'Ventas y comunidad',
    'Raise reputation. Each handles ~500 customers with a ticket system; you handle the first 150 yourself.': 'Suben la reputación. Cada uno atiende ~500 clientes con un sistema de tickets; los primeros 150 los atiendes tú.',
    'Each cuts reputation loss from outages and failures by 10% and stops 10% of botched maintenance.': 'Cada uno reduce un 10% la reputación perdida por caídas y averías y evita el 10% de los mantenimientos chapuceros.',
    'Each cuts carrier outage chance by 15%.': 'Cada uno reduce un 15% la probabilidad de caída de los operadores.', 'Each adds +10% sign-ups.': 'Cada uno añade +10% de altas.',
    // services
    'Basic filtering': 'Filtrado básico', 'Advanced mitigation': 'Mitigación avanzada', 'In-house scrubbing': 'Limpieza propia', 'Local snapshots': 'Snapshots locales',
    'Offsite replicated': 'Réplica externa', 'Manual setup': 'Instalación manual', 'Customers email you for every change.': 'Los clientes te escriben para cada cambio.',
    'Open-source panel': 'Panel de código abierto', 'Free software you host and patch yourself.': 'Software libre que alojas y parcheas tú.',
    'Commercial panel': 'Panel comercial', 'Polished panel with one-click modpacks.': 'Panel pulido con modpacks en un clic.',
    // news events
    'Budget price war': 'Guerra de precios económicos', 'Several budget hosts slashed their prices to grab market share.': 'Varios hosts económicos han recortado precios para ganar cuota de mercado.',
    'Big Minecraft update released': 'Sale una gran actualización de Minecraft', 'A major game update brings old players back. Everyone wants a fresh server.': 'Una gran actualización trae de vuelta a jugadores antiguos. Todos quieren un servidor nuevo.',
    'Modpack craze': 'Fiebre de los modpacks', 'A new tech modpack is topping every launcher chart.': 'Un nuevo modpack técnico encabeza todos los launchers.',
    'Competitor goes bankrupt': 'Un competidor quiebra', 'A large host shut down overnight. Thousands of servers need a new home.': 'Un host grande ha cerrado de la noche a la mañana. Miles de servidores necesitan casa nueva.',
    'Competitor launches cheap plans': 'Un competidor lanza planes baratos', 'A well-funded newcomer is selling Standard plans almost at cost.': 'Un recién llegado con mucha financiación vende planes Estándar casi a precio de coste.',
    'Console Bedrock boom': 'Boom de Bedrock en consolas', 'Cross-play features pushed console players to rent their own Bedrock servers.': 'El juego cruzado ha llevado a los jugadores de consola a alquilar sus propios servidores Bedrock.',
    'Streamer SMP trend': 'Moda de los SMP de streamers', 'Big streamers are running SMPs and their viewers want lag-free servers.': 'Los grandes streamers montan SMPs y sus espectadores quieren servidores sin lag.',
    'Minigame network boom': 'Boom de las redes de minijuegos', 'Minigame networks are growing fast and buying capacity in bulk.': 'Las redes de minijuegos crecen rápido y compran capacidad al por mayor.',
    'Cloud hardware refresh': 'Renovación de hardware en la nube', 'A cloud giant dumped thousands of old servers on BidBay. Hardware got cheaper.': 'Un gigante de la nube ha soltado miles de servidores viejos en BidBay. El hardware se abarata.',
    'Counterfeit RAM scandal': 'Escándalo de RAM falsificada', 'Fake memory modules flooded the market. Trusted parts cost more for a while.': 'Módulos de memoria falsos inundan el mercado. Las piezas fiables cuestan más durante un tiempo.',
    'DRAM shortage': 'Escasez de DRAM', 'Memory makers shifted production to AI servers. RAM and server prices jumped.': 'Los fabricantes de memoria se han pasado a servidores de IA. Se disparan los precios de RAM y servidores.',
    'Server CPU price cuts': 'Bajan los precios de CPUs de servidor', 'A new CPU generation launched and older parts got cheaper.': 'Ha salido una nueva generación de CPUs y las piezas antiguas se abaratan.',
    'Transit price drop': 'Baja el precio del tránsito', 'Carriers are fighting over customers. IP transit got cheaper.': 'Los operadores se pelean por clientes. El tránsito IP se abarata.',
    'European energy crisis': 'Crisis energética europea', 'Gas shortages pushed up electricity prices across Europe.': 'La escasez de gas ha subido la electricidad en toda Europa.',
    'US heat wave': 'Ola de calor en EE. UU.', 'Record temperatures strain the US grid and raise power prices.': 'Temperaturas récord ponen al límite la red de EE. UU. y suben la electricidad.',
    'Asian chip supply glitch': 'Problemas de suministro de chips en Asia', 'Shipping delays push up hardware prices and Asian power costs.': 'Los retrasos en envíos suben el hardware y la electricidad en Asia.',
    'Summer holidays': 'Vacaciones de verano', 'School is out: kids want servers for their friends.': 'Se acabó el cole: los chavales quieren servidores para sus amigos.',
    'Back to school': 'Vuelta al cole', 'Players have less time. Demand cools down for a while.': 'Los jugadores tienen menos tiempo. La demanda baja una temporada.',
    // hardware notes
    'Decade-old, HDD storage': 'De hace una década, almacenamiento HDD', 'Ancient, rock-bottom price': 'Antiquísimo, precio por los suelos', 'Old desktop chip, SSD': 'Chip de escritorio antiguo, SSD',
    'Cheapest Standard node': 'El nodo Estándar más barato', 'ECC, steady': 'ECC, estable', 'Many cores, slow per core': 'Muchos núcleos, lentos por núcleo', 'Cheapest Premium node': 'El nodo Premium más barato',
    'X3D cache + ECC': 'Caché X3D + ECC', 'Old but cheap': 'Viejo pero barato', 'Common budget game node': 'Nodo económico típico para juegos', 'Solid all-rounder': 'Buen todoterreno',
    'Big cache, modpack-friendly': 'Mucha caché, ideal para modpacks', 'Server-grade Zen 4, ECC': 'Zen 4 de servidor, ECC', 'Fast but power-hungry': 'Rápido pero gasta mucho',
    'Premium-capable': 'Apto para Premium', 'Newest gen, Gen5 NVMe': 'Última generación, NVMe Gen5',
    // client types
    'a minigame network with a few thousand daily players': 'una red de minijuegos con unos miles de jugadores al día', 'a modpack team that hosts official servers for our packs': 'un equipo de modpacks que aloja los servidores oficiales de nuestros packs',
    'an esports organisation running Minecraft tournaments': 'una organización de esports que monta torneos de Minecraft', 'a school district using Minecraft in classrooms': 'un distrito escolar que usa Minecraft en clase',
    'a group of streamers starting a new SMP season': 'un grupo de streamers que empieza una nueva temporada de SMP', 'a console-first community on Bedrock': 'una comunidad de consola en Bedrock',
    'an agency building branded Minecraft maps for big companies': 'una agencia que crea mapas de Minecraft para grandes marcas',
  },
  pat: {
    '{} demand {}%': 'Demanda {0} {1}%',
    'NVMe server with {} GB+': 'Servidor NVMe con {0} GB+', 'SSD + CPU score {}+, below Premium': 'SSD + puntuación CPU {0}+, por debajo de Premium', 'SSD + CPU score {}+': 'SSD + puntuación CPU {0}+',
    'NVMe + CPU score {}+': 'NVMe + puntuación CPU {0}+', 'HDD, or CPU score under {}': 'HDD, o puntuación CPU por debajo de {0}',
    'Raise reputation. Each handles ~{} customers with a ticket system; you handle the first {} yourself.': 'Suben la reputación. Cada uno atiende ~{0} clientes con un sistema de tickets; los primeros {1} los atiendes tú.',
    'Each adds {}% sign-ups.': 'Cada uno añade {0}% de altas.', 'Each cuts reputation loss from outages and failures by {}%.': 'Cada uno reduce un {0}% la reputación perdida por caídas y averías.',
    'Each cuts reputation loss from outages and failures by {#}% and stops {#}% of botched maintenance.': 'Cada uno reduce un {0}% la reputación perdida por caídas y averías y evita el {1}% de los mantenimientos chapuceros.',
    'Each cuts carrier outage chance by {}%.': 'Cada uno reduce un {0}% la probabilidad de caída de los operadores.',
  },
});

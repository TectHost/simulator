// Spanish: map, city drawer, private cables, moving datacenter, Servers tab and builder. Format: see js/core/i18n.js.
addLang('es', 'Español', {
  exact: {
    // map HUD and city drawer tabs
    'Hide': 'Ocultar', 'Show': 'Mostrar',
    'Status': 'Estado', 'Transit': 'Tránsito', 'Protect': 'Protección', 'Datacenters': 'Datacenters', 'City': 'Ciudad',
    'Network quality': 'Calidad de red', 'Outage chance': 'Probabilidad de caída',
    // power redundancy
    'Power redundancy': 'Redundancia eléctrica', 'Single feed': 'Una sola acometida', 'One power feed, no backup': 'Una acometida eléctrica, sin respaldo',
    'A+B power feeds': 'Acometidas A+B', 'Two independent feeds to every rack': 'Dos acometidas independientes en cada rack',
    'N+1 UPS and generators': 'SAI y generadores N+1', 'Battery bridge and a spare diesel generator': 'Baterías puente y un generador diésel de reserva',
    '2N full redundancy': 'Redundancia 2N completa', 'Every power and cooling path doubled': 'Cada ruta de energía y refrigeración duplicada',
    'Billed by the datacenter per rack.': 'El datacenter lo cobra por rack.',
    'Your own building: you pay for the whole plant, so it costs more. Downgrading refunds nothing.': 'Tu propio edificio: pagas toda la instalación, así que cuesta más. Bajar de nivel no devuelve nada.',
    // map
    'Cost level:': 'Nivel de coste:', '$ cheap': '$ barato', '$$$ pricey': '$$$ caro', 'Reset': 'Centrar', 'Drag or WASD to move · wheel to zoom': 'Arrastra o WASD para moverte · rueda para zoom',
    'Cost level': 'Nivel de coste', 'Space cost': 'Coste del espacio', 'Transit price': 'Precio del tránsito', 'Hardware import': 'Importación de hardware',
    'Disaster risk': 'Riesgo de desastre', 'Cable reach': 'Alcance por cable', 'operated by': 'operado por', 'Move-in': 'Entrada', 'Presence fee': 'Cuota de presencia',
    'Rack': 'Rack', 'Racks': 'Racks', 'Outage risk': 'Riesgo de caída', 'Servers here': 'Servidores aquí', 'Pick your first location:': 'Elige tu primera ubicación:',
    'Manage servers here': 'Gestionar servidores aquí', 'Close location': 'Cerrar ubicación', 'Tier': 'Tier', 'Carrier': 'Operador', '$/mo': '$/mes',
    'DDoS protection': 'Protección DDoS', '(tier + DDoS-filtered transit).': '(nivel + tránsito con filtrado DDoS).', 'Transit lost': 'Tránsito perdido',
    'Move to another datacenter': 'Mudarse a otro datacenter', 'Move': 'Mudarse', 'with no downtime': 'sin cortes', 'Moved': 'Mudado',
    ', with downtime': ', con cortes', 'Transit not on site there is cancelled:': 'Se cancela el tránsito que allí no está disponible:',
    'no customers here, so nobody notices': 'aquí no hay clientes, nadie lo nota',
    // cables
    'Private cables': 'Cables privados', 'From': 'De', ': click the other end · Esc cancels': ': haz clic en el otro extremo · Esc cancela',
    'Click the first of your locations': 'Haz clic en la primera de tus ubicaciones', 'Lay cable': 'Tender cable', 'over land': 'por tierra', 'Build cable': 'Construir cable',
    'Cut': 'Cortar', 'Linked to': 'Conectado a', 'Route': 'Ruta', 'Cost': 'Coste', 'No cables here yet.': 'Aún no hay cables aquí.',
    'on the map to draw one.': 'en el mapa para trazar uno.', 'Same location': 'Misma ubicación', 'Needs your own facility at one end': 'Necesita tu propio datacenter en un extremo',
    'Already linked': 'Ya conectadas', 'Cut this cable?': '¿Cortar este cable?', 'Cut cable': 'Cortar cable', 'Lit a private cable': 'Cable privado activado', 'Cable lit:': 'Cable activado:',
    // servers tab
    'Location:': 'Ubicación:', 'Offers are for': 'Las ofertas son de', 'Rented dedicated servers': 'Servidores dedicados alquilados', 'Build your own': 'Monta los tuyos',
    'Server builder, racks and power': 'Montaje de servidores, racks y electricidad', 'Stock': 'Stock', 'all ok': 'todo bien', 'Free GB': 'GB libres',
    'Red: no room for the biggest plan of that category. Gold: room for fewer than 3.': 'Rojo: no cabe el plan más grande de esa categoría. Dorado: caben menos de 3.',
    'Only empty servers can be removed; move their clients first. Owned servers sell for 40%.': 'Solo se pueden quitar servidores vacíos; mueve antes a sus clientes. Los propios se venden por el 40%.',
    'No servers yet. Buy one on the left.': 'Aún no hay servidores. Compra uno a la izquierda.', 'Go to map': 'Ir al mapa', 'Open a location on the Map first.': 'Primero abre una ubicación en el Mapa.',
    'shared': 'compartido', 'Rent': 'Alquilar', 'Owned': 'Propio', 'Rented': 'Alquilado', 'Reseller': 'Revendedor', 'Bought ×': 'Comprado ×',
    'Showing servers that fit:': 'Mostrando servidores aptos para:', 'Clear filters': 'Quitar filtros',
    'Move clients & cancel': 'Mover clientes y cancelar', 'No room to move clients': 'No hay sitio para mover clientes',
    'Build server': 'Montar servidor', 'No rack space/power': 'Sin espacio/potencia en rack', 'Rent rack': 'Alquilar rack', 'Return rack': 'Devolver rack',
    'CPU': 'CPU', 'Storage': 'Almacenamiento', 'Summary': 'Resumen', 'Price': 'Precio', 'Parts': 'Piezas', 'Hardware index': 'Índice de hardware', 'Size': 'Tamaño',
    '1U barebone (Supermicro-class)': 'Barebone 1U (tipo Supermicro)', '2U dual-PSU barebone': 'Barebone 2U con doble fuente',
    // hardware faults and BidBay
    'Fan failed': 'Ventilador averiado', 'Power supply died': 'Fuente de alimentación muerta', 'RAM stick failed': 'Módulo de RAM averiado',
    'One mirrored drive failed': 'Falló un disco del espejo', 'Both mirrored drives failed': 'Fallaron los dos discos en espejo', 'Motherboard failed': 'Placa base averiada', 'CPU died': 'CPU muerta',
    'Its customers wait offline.': 'Sus clientes esperan sin servicio.', 'Data lost: no backups!': '¡Datos perdidos: no hay copias de seguridad!',
    'Likely fixable': 'Probablemente reparable', 'Maybe fixable': 'Quizá reparable', 'Long shot': 'Poco probable', 'Buy': 'Comprar', 'Repair': 'Reparar',
    'BidBay used hardware': 'Hardware usado en BidBay', 'Tested working': 'Probado y funcionando', 'Used: fails twice as often, may arrive dead': 'Usado: falla el doble y puede llegar muerto',
    'No listings this week.': 'No hay anuncios esta semana.',
    'No room to move these clients': 'No hay sitio para mover a estos clientes', 'Move and cancel': 'Mover y cancelar', 'Open': 'Abrir',
  },
  pat: {
    '{}/mo · -{}% outages': '{0}/mes · -{1}% caídas', '{}/mo · build {}': '{0}/mes · construir {1}', '{}/mo · build {} · -{}% outages': '{0}/mes · construir {1} · -{2}% caídas',
    'Build for {}': 'Construir por {0}', 'Outage chance here: {}%/day': 'Probabilidad de caída aquí: {0}%/día',
    '{}: power redundancy set to {}.': '{0}: redundancia eléctrica cambiada a {1}.',
    // map
    'Red pin: network over {}%, add IP transit': 'Pin rojo: red por encima del {0}%, añade tránsito IP', '{} location(s) · coverage {}': '{0} ubicación(es) · cobertura {1}',
    'Private cables unlock at {}.': 'Los cables privados se desbloquean en {0}.', '{} (index {})': '{0} (índice {1})', '${}/kWh': '${0}/kWh',
    '(×{} for location #{})': '(×{0} por ser la ubicación #{1})', 'reseller from ${}/GB ({} nodes), {} dedicated models': 'reventa desde ${0}/GB ({1} nodos), {2} modelos dedicados',
    'reseller from ${}/GB ({} nodes)': 'reventa desde ${0}/GB ({1} nodos)', '{} dedicated models': '{0} modelos dedicados',
    'Open in {}': 'Abrir en {0}', 'Expand to {}': 'Ampliar a {0}', 'Pick your first location: {}': 'Elige tu primera ubicación: {0}', '{}/mo · {} kW': '{0}/mes · {1} kW', '${}/kWh (PUE {})': '${0}/kWh (PUE {1})',
    '{} carriers on site: {}': '{0} operadores en el sitio: {1}', '{} carriers on site + IX: {}': '{0} operadores en el sitio + IX: {1}',
    '{} datacenters in {}. Prices include the local space cost (×{}).': '{0} datacenters en {1}. Los precios incluyen el coste local del espacio (×{2}).',
    '{} Gbps · {} down/day{}': '{0} Gbps · {1} caídas/día{2}', '{} Gbps · {} down/day': '{0} Gbps · {1} caídas/día', '{}/mo · absorbs {} Gbps': '{0}/mes · absorbe {1} Gbps',
    '{} · PUE {} · {} kW racks': '{0} · PUE {1} · racks de {2} kW', '{} servers · {} customers · {}/mo': '{0} servidores · {1} clientes · {2}/mes',
    'Network {} / {} Gbps': 'Red {0} / {1} Gbps', 'Racks {} · {}/{} U · {}/{} kW': 'Racks {0} · {1}/{2} U · {3}/{4} kW', 'Network quality {}': 'Calidad de red {0}',
    '{} GB of customer RAM uses ~{} Mbps. Transit here costs ×{} the base price. Tier {} reaches the whole internet on its own; tier {} is cheaper or regional. Hover a carrier for details. Two carriers keep you online when one fails. Spare capacity also soaks up DDoS traffic your protection lets through.':
      '{0} GB de RAM de clientes usan ~{1} Mbps. Aquí el tránsito cuesta ×{2} el precio base. El tier {3} llega a todo internet por sí solo; el tier {4} es más barato o regional. Pasa el ratón por un operador para ver detalles. Con dos operadores sigues en línea si uno falla. La capacidad sobrante también absorbe el tráfico DDoS que tu protección deja pasar.',
    'Filtering here: {} Gbps': 'Filtrado aquí: {0} Gbps', 'Attacks bigger than this spill into your spare transit; if that is full, {} goes offline.': 'Los ataques mayores pasan a tu tránsito sobrante; si está lleno, {0} se cae.',
    // cables
    "Can't lay {}": 'No se puede tender {0}', 'Lay cable {}?': '¿Tender cable {0}?', '{} km {}:': '{0} km {1}:', '{} km {}': '{0} km {1}',
    'to build, then {}/mo. {} Gbps between both sites.': 'de obra, luego {0}/mes. {1} Gbps entre ambos sitios.', 'Not enough money: it costs {}.': 'No te llega el dinero: cuesta {0}.',
    "{} Gbps between two of your locations. Each end borrows the other's spare transit when its own fails or is attacked, and serves the other end's region at {} reach. One end must be your own facility. Use":
      '{0} Gbps entre dos de tus ubicaciones. Cada extremo usa el tránsito sobrante del otro cuando el suyo falla o sufre un ataque, y sirve a la región del otro extremo con un {1} de alcance. Un extremo debe ser tu propio datacenter. Usa',
    '{} - {} ({} km).': '{0} - {1} ({2} km).', '{} - {}: the build cost is not refunded.': '{0} - {1}: no se devuelve lo que costó la obra.', 'Cut the cable {} - {}.': 'Cable {0} - {1} cortado.',
    // moving datacenter
    'customers see an outage: reputation drops, ~{} cancel, contracts get SLA credits': 'los clientes sufren un corte: baja la reputación, ~{0} se dan de baja y los contratos reciben compensación por SLA',
    'With downtime · {}': 'Con cortes · {0}', 'No downtime · {}': 'Sin cortes · {0}', '{} × {}/mo · {} kW': '{0} × {1}/mes · {2} kW',
    'Servers, customers and contracts move with you. With downtime: {}. No downtime: you also pay one more month of {} (presence + racks) while both run.':
      'Servidores, clientes y contratos se mudan contigo. Con cortes: {0}. Sin cortes: pagas además un mes más de {1} (presencia + racks) mientras ambos funcionan.',
    'Move to {}?': '¿Mudarse a {0}?', '(move-in {} + {} for running both)': '(entrada {0} + {1} por mantener ambos)', '{} now{}.': '{0} ahora{1}.',
    'Moved {}': 'Mudado {0}', 'from {} to {}{}.': 'de {0} a {1}{2}.', 'from {} to {}.': 'de {0} a {1}.', 'to {}': 'a {0}', '{}: planned downtime for the move.': '{0}: corte programado por la mudanza.',
    'the move in {}': 'la mudanza en {0}',
    // servers tab
    '{} is a {} location: power ${}/kWh, space ×{}, transit ×{}. Rented prices here ×{}.': '{0} es una ubicación {1}: electricidad ${2}/kWh, espacio ×{3}, tránsito ×{4}. Precios de alquiler aquí ×{5}.',
    ': each building has its own upstream hosts and dedicated providers, so another datacenter in {} may sell different hardware.': ': cada edificio tiene sus propios proveedores de reventa y de dedicados, así que otro datacenter en {0} puede vender otro hardware.',
    'Reseller space in {}': 'Espacio de reventa en {0}', '{} node(s) · from ${}/GB': '{0} nodo(s) · desde ${1}/GB', '{} node(s)': '{0} nodo(s)', 'from {}': 'desde {0}',
    'Rented dedicated in {}': 'Dedicados alquilados en {0}', '{} offer(s) · from {}': '{0} oferta(s) · desde {1}', '{} offer(s)': '{0} oferta(s)', '{} rack(s) here': '{0} rack(s) aquí',
    '{} node': 'Nodo {0}', 'via {} · ${}/GB': 'vía {0} · ${1}/GB', '{} · shared': '{0} · compartido', 'shared {}': 'compartido {0}', 'CPU score {}': 'Puntuación CPU {0}',
    '{} setup': '{0} de instalación', 'Sell {}': 'Vender {0}', '{} server(s) · {}/{} GB': '{0} servidor(es) · {1}/{2} GB', 'Fleet ({})': 'Flota ({0})', '{#} low': '{0} bajo(s)',
    '{} slice {} GB #{}': 'Porción {0} de {1} GB #{2}', '{} slice {} GB': 'Porción {0} de {1} GB',
    '{} · score {} · {}W · {}': '{0} · puntuación {1} · {2}W · {3}', '(import ×{})': '(importación ×{0})', '{} W · {}/mo': '{0} W · {1}/mes',
    'Racks in {}': 'Racks en {0}', '{} rack(s) · {}/mo each · {} kW each': '{0} rack(s) · {1}/mes cada uno · {2} kW cada uno', 'Space {}/{} U': 'Espacio {0}/{1} U', 'Power {}/{} kW': 'Potencia {0}/{1} kW',
    '{} shared': '{0} compartidos', 'https://{}': 'https://{0}', '{}, {}, {} GB {}, {}x {}': '{0}, {1}, {2} GB {3}, {4}x {5}',
    'Move clients off {}?': '¿Sacar a los clientes de {0}?', '{} clients move to': '{0} clientes se mudan a', '. Then the server is {}.': '. Después el servidor se {0}.',
    'sold for {}': 'vende por {0}', 'Moved {} clients off {}.': '{0} clientes sacados de {1}.', 'Removed {}.': '{0} retirado.',
    'needs {} GB on a {} server ({}) in {}: contracts stay in their location, and the free space there adds up to less. Add a server first.':
      'necesita {0} GB en un servidor {1} ({2}) en {3}: los contratos se quedan en su ubicación y el espacio libre allí no llega. Añade antes un servidor.',
    "needs {} GB on a {} server ({}), in one piece: a game server can't be split over two machines, and the biggest free space is {} GB. Add a server first.":
      'necesita {0} GB en un servidor {1} ({2}), de una pieza: un servidor de juego no se puede repartir entre dos máquinas, y el mayor hueco libre es de {3} GB. Añade antes un servidor.',
    // hardware faults and BidBay
    '{}: {}: {}': '{0}: {1}: {2}', '{} (the provider pays)': '{0} (paga el proveedor)', '{} ({} repair)': '{0} (reparación de {1})',
    '{}, offline for {} day(s). {}': '{0}, fuera de servicio {1} día(s). {2}', '{}, offline for {} day(s).': '{0}, fuera de servicio {1} día(s).',
    '{}, the spare part took over. No downtime.': '{0}, la pieza de repuesto tomó el relevo. Sin cortes.', '{}. No downtime.': '{0}. Sin cortes.',
    'Backups restored {} customers on other servers.': 'Las copias de seguridad restauraron {0} clientes en otros servidores.',
    '{} is repaired and back online.': '{0} está reparado y vuelve a funcionar.', '{} stayed offline': '{0} siguió sin servicio', 'data loss on {}': 'la pérdida de datos en {0}',
    'Under repair: {} · {} day(s) left': 'En reparación: {0} · quedan {1} día(s)', 'Broken: {}': 'Averiado: {0}', 'Repair {}': 'Reparar {0}', 'Repair {}?': '¿Reparar {0}?',
    'Sold as broken: {}': 'Se vende averiado: {0}', '· {#}% positive': '· {0}% positivas', 'new {}': 'nuevo {0}', '{} · {} GB': '{0} · {1} GB', 'Used {} {} GB': '{0} {1} GB usado',
    '{} listing(s) · new every week': '{0} anuncio(s) · nuevos cada semana',
    'Used servers from other hosts, shipped to {}. They need rack space like your own builds. Broken ones are cheap: pay for the repair and hope it works, or it gets scrapped for {} of what you paid.':
      'Servidores usados de otros hosts, enviados a {0}. Necesitan espacio en rack como los que montas tú. Los averiados son baratos: paga la reparación y cruza los dedos, o se desguaza por el {1} de lo que pagaste.',
    "{}. Parts and remote hands: {} · {}. If it can't be fixed, that money is lost and the server is scrapped for {}.":
      '{0}. Piezas y manos remotas: {1} · {2}. Si no tiene arreglo, ese dinero se pierde y el servidor se desguaza por {3}.',
    'Not enough money: the repair costs {}.': 'No te llega el dinero: la reparación cuesta {0}.',
    'Repairing {}:': 'Reparando {0}:', 'online in {} day(s).': 'en servicio en {0} día(s).', 'Fixable! {} is online in {} day(s)': '¡Tiene arreglo! {0} vuelve en {1} día(s)',
    '{} is beyond repair.': '{0} no tiene arreglo.', 'Scrapped for {}.': 'Desguazado por {0}.', '{} is beyond repair, scrapped for {}': '{0} no tiene arreglo, desguazado por {1}',
    '{} from {} arrived dead:': '{0} de {1} llegó muerto:', '{} arrived dead: {}': '{0} llegó muerto: {1}',
  },
});

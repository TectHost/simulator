// Spanish: what happens during play: log lines, toasts, emails, contracts and the results of actions. Format: see js/core/i18n.js.
// Emails are translated line by line, so every line of a mail body is its own entry.
addLang('es', 'Español', {
  exact: {
    'Company founded. Pick a city on the map!': 'Empresa fundada. ¡Elige una ciudad en el mapa!', 'Unnamed Hosting': 'Hosting sin nombre',
    'Cancelled:': 'Bajas:', 'no free capacity': 'sin capacidad libre', ', no free capacity': ', sin capacidad libre', 'Lost sale:': 'Venta perdida:',
    'customers left over your price rise': 'clientes se fueron por tu subida de precios', 'Payday:': 'Día de pago:', 'paid into your balance': 'sumado a tu saldo',
    'Bankrupt.': 'En quiebra.', 'The bank closed your account.': 'El banco ha cerrado tu cuenta.', 'Open a location first': 'Primero abre una ubicación',
    'Contract signed:': 'Contrato firmado:', 'Contract signed with': 'Contrato firmado con', 'Contract renewed': 'Contrato renovado', 'Contract ended': 'Contrato terminado',
    'Our contract has ended and we decided to move on. Thanks for hosting us.': 'Nuestro contrato ha terminado y hemos decidido irnos. Gracias por alojarnos.',
    'SLA breach: service credit applied': 'Incumplimiento del SLA: compensación aplicada', 'Opened': 'Abierto', 'Upgraded to': 'Has subido a',
    'You left the upstream marketplace: register a domain and build a website in': 'Has dejado el marketplace del proveedor: registra un dominio y crea una web en',
    'Clear inbox?': '¿Vaciar el correo?', 'Clear': 'Vaciar',
    'Deletes every read email. Unread mail and offers still waiting for a reply are kept.': 'Borra todos los correos leídos. Se conservan los no leídos y las ofertas pendientes de respuesta.',
    'Deletes every unread email. Read mail and offers still waiting for a reply are kept.': 'Borra todos los correos no leídos. Se conservan los leídos y las ofertas pendientes de respuesta.',
    'Register a domain': 'Registrar un dominio', 'Register': 'Registrar', 'Name (letters, numbers, dashes)': 'Nombre (letras, números, guiones)', 'Ending': 'Terminación',
    'Use 2-30 letters, numbers or dashes.': 'Usa de 2 a 30 letras, números o guiones.', 'Pick an ending from the list.': 'Elige una terminación de la lista.',
    'Start over?': '¿Empezar de nuevo?', 'This deletes the save of': 'Esto borra la partida de', '. Other profiles are kept.': '. Los demás perfiles se conservan.',
    'Delete and restart': 'Borrar y empezar', 'Your current game stays saved as its own profile.': 'Tu partida actual queda guardada como su propio perfil.',
    'Delete profile?': '¿Borrar perfil?', 'Thanks,': 'Gracias,',
    'Welcome to BlockHost': 'Bienvenido a BlockHost',
  },
  pat: {
    // emails (line by line)
    'Hi {} team,': 'Hola, equipo de {0}:', "We're {}, {}. We're looking for a new host and would like:": 'Somos {0}, {1}. Buscamos un nuevo proveedor y nos gustaría:',
    '- {} GB of {} servers ({})': '- {0} GB de servidores {1} ({2})', '- hosted {}': '- alojados {0}', 'in {}': 'en {0}', 'somewhere in {}': 'en algún lugar de {0}',
    '- {} Gbps of dedicated bandwidth on top of normal traffic': '- {0} Gbps de ancho de banda dedicado además del tráfico normal',
    '- at least {} DDoS protection at that location': '- al menos protección DDoS {0} en esa ubicación',
    'We can pay ${}/GB per month ({}/mo) on a {}-month contract. Please answer by day {}.': 'Podemos pagar ${0}/GB al mes ({1}/mes) con un contrato de {2} meses. Por favor, responded antes del día {3}.',
    'Hosting request: {} GB {} {}': 'Solicitud de hosting: {0} GB {1} {2}', 'Re: {}': 'Re: {0}',
    'OK, you drive a hard bargain. We can do ${}/GB ({}/mo). The offer in the first email is updated. {}': 'Vale, negociáis duro. Podemos llegar a ${0}/GB ({1}/mes). La oferta del primer correo queda actualizada. {2}',
    "Sorry, that's above our budget. We've decided to go with another host. {}": 'Lo sentimos, se sale de nuestro presupuesto. Hemos decidido irnos con otro proveedor. {0}',
    "That's more than we can pay. Our original offer still stands. {}": 'Es más de lo que podemos pagar. Nuestra oferta original sigue en pie. {0}',
    "We're happy with the service and renewed for another {} months. Thanks!": 'Estamos contentos con el servicio y renovamos {0} meses más. ¡Gracias!',
    "Our servers in {} had problems today. Per our SLA we've applied a {} credit to this month's bill. Please make sure it doesn't happen again.":
      'Nuestros servidores en {0} han tenido problemas hoy. Según nuestro SLA hemos aplicado una compensación de {1} a la factura de este mes. Que no vuelva a pasar, por favor.',
    "Welcome aboard, {}. Pick a city on the Map and open a location, then rent reseller slices of our nodes in Servers. Bigger clients will email you here with requests: check their requirements before you accept. Market news shows up in the News tab. Your money is settled at the end of every {}-day month. Good luck!":
      'Bienvenidos, {0}. Elegid una ciudad en el Mapa y abrid una ubicación; luego alquilad porciones de nuestros nodos en Servidores. Los clientes grandes os escribirán aquí con sus peticiones: revisad los requisitos antes de aceptar. Las noticias del mercado salen en la pestaña Noticias. El dinero se liquida al final de cada mes de {1} días. ¡Suerte!',
    // bank statement (line by line)
    'Statement for month {}: {}': 'Extracto del mes {0}: {1}', 'Revenue: {}': 'Ingresos: {0}', 'Costs: {}': 'Costes: {0}', 'Profit: {}': 'Beneficio: {0}', 'New balance: {}': 'Saldo nuevo: {0}',
    'Your account is overdrawn. Below {} we will close it.': 'Tu cuenta está en descubierto. Por debajo de {0} la cerraremos.',
    // customers and sales
    'New {}:': 'Nuevo {0}:', '{} from {} ({} GB in {})': '{0} desde {1} ({2} GB en {3})', '· {} GB · {}': '· {0} GB · {1}',
    'no hardware for {} ({})': 'no hay hardware para {0} ({1})',  ', no hardware for {} ({})': ', no hay hardware para {0} ({1})', '{} wanted {} GB {}: {}.': '{0} quería {1} GB {2}: {3}.',
    '{} cancelled over the rise': '{0} se dieron de baja por la subida', 'Repriced {} customers to your current plan prices': '{0} clientes pasados a tus precios actuales',
    'Reputation -{}.': 'Reputación -{0}.', 'Reputation {}': 'Reputación {0}', '{} Rep -{}': '{0} Rep -{1}', '{} Rep {}': '{0} Rep {1}',
    '{} cancelled after {}:': '{0} bajas tras {1}:', 'customers left after {}': 'clientes se fueron tras {0}',
    // network and incidents
    '{} network is full ({}): customers lag and cancel. Add IP transit on the Map.': 'La red de {0} está llena ({1}): los clientes tienen lag y se van. Añade tránsito IP en el Mapa.',
    '{} network at {}. Add IP transit before it fills up.': 'Red de {0} al {1}. Añade tránsito IP antes de que se llene.',
    '{}: {} Gbps DDoS attack absorbed by your filtering.': '{0}: ataque DDoS de {1} Gbps absorbido por tu filtrado.',
    '{}: {} Gbps DDoS attack, {} Gbps got past your filters into spare transit. Some lag.': '{0}: ataque DDoS de {1} Gbps, {2} Gbps pasaron tus filtros al tránsito sobrante. Algo de lag.',
    '{}: {} Gbps DDoS attack knocked the location offline!': '{0}: ¡un ataque DDoS de {1} Gbps ha tumbado la ubicación!', 'the attack on {}': 'el ataque a {0}',
    '{}: facility outage!': '{0}: ¡caída del datacenter!', 'the outage in {}': 'la caída en {0}', '{}: all transit down ({})!': '{0}: ¡todo el tránsito caído ({1})!',
    '{} went offline': '{0} se ha caído', '({} down)': '({0} caído)', '{}: network congested ({} down).': '{0}: red congestionada ({1} caído).',
    '{}: network congested.': '{0}: red congestionada.', 'lag in {}': 'el lag en {0}', '{}: {} went down, traffic rerouted.': '{0}: {1} se ha caído, tráfico redirigido.',
    '{} hardware failure ({} repair).': 'Avería de hardware en {0} (reparación {1}).', '{} cancelled after the attack on {}:': '{0} bajas tras el ataque a {1}:',
    '{} cancelled after the outage in {}:': '{0} bajas tras la caída en {1}:', '{} cancelled after lag in {}:': '{0} bajas tras el lag en {1}:',
    // contracts
    'Location: {}': 'Ubicación: {0}', 'Location in {}': 'Ubicación en {0}', '{} GB free on {} servers ({}): you have {} GB': '{0} GB libres en servidores {1} ({2}): tienes {3} GB',
    '{} Gbps of spare bandwidth: you have {}': '{0} Gbps de ancho de banda sobrante: tienes {1}', '{} or better': '{0} o superior',
    '{}, {} GB for {} months.': '{0}, {1} GB durante {2} meses.', '· {}/mo': '· {0}/mes',
    // actions
    'Added {} in {}.': '{0} añadido en {1}.', 'Opened {} in {}.': '{0} abierto en {1}.', 'Closed {}.': '{0} cerrado.', '{}: added {} Gbps of {}.': '{0}: añadidos {1} Gbps de {2}.',
    'Kicked {} ({} GB in {}).': '{0} expulsado ({1} GB en {2}).', 'End · {}': 'Rescindir · {0}', 'Ended the contract with {} early: paid {}.': 'Contrato con {0} rescindido antes de tiempo: pagado {1}.',
    '{} leaves now. You pay {}: half of what is left on the contract ({}/mo until day {}).': '{0} se va ahora. Pagas {1}: la mitad de lo que queda del contrato ({2}/mes hasta el día {3}).',
    "We received your termination payment of {}. We'll move our servers elsewhere.": 'Hemos recibido vuestro pago por rescisión de {0}. Nos llevamos los servidores a otro sitio.',
        '{}: rented a rack.': '{0}: rack alquilado.', 'Upgraded to {}!': '¡Has subido a {0}!', '{} · ${}/yr': '{0} · ${1}/año', 'Not enough money: {} costs ${}.': 'No te llega el dinero: {0} cuesta ${1}.',
    'Registered {}.': '{0} registrado.', 'Launched website: {}.': 'Web lanzada: {0}.', 'Hired: {}.': 'Contratado: {0}.', '{} started.': '{0} en marcha.', '{} stopped.': '{0} parado.',
    '{}: DDoS protection set to {}.': '{0}: protección DDoS cambiada a {1}.', 'Switched to {}.': 'Cambiado a {0}.', 'Borrowed {}.': 'Préstamo de {0}.', 'Repaid {}.': 'Devuelto {0}.',
    '(day {}) will be gone for good.': '(día {0}) se perderá para siempre.',
  },
});

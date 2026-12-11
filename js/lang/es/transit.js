// Spanish: Tier 2 carrier stage (selling IP transit: Transit tab, Sell tab, Inbox requests). Format: see js/core/i18n.js.
addLang('es', 'Español', {
  exact: {
    'Sold': 'Vendido', 'Sell': 'Vender', 'Sell IP transit': 'Vender tránsito IP', 'Selling IP transit': 'Venta de tránsito IP', 'IP transit sales': 'Ventas de tránsito IP',
    'Selling': 'Venta', 'On': 'Activa', 'Off': 'Apagada', 'Off: buyers ask in the Inbox': 'Apagada: los compradores piden en el Correo',
    'Stop selling': 'Dejar de vender', 'Sell here': 'Vender aquí', 'Keep free for your servers': 'Reservar para tus servidores', 'Price': 'Precio',
    'Use policy': 'Usar política', 'Use the policy everywhere': 'Usar la política en todos', 'Policy': 'Política', 'Custom': 'Propia',
    'PoP': 'PoP', 'Buyer interest': 'Interés de compradores', 'Transit used': 'Tránsito usado', 'Committed': 'Comprometido', 'Revenue': 'Ingresos',
    'Add transit': 'Añadir tránsito', 'Add transit at every PoP': 'Añadir tránsito en todos los PoP', 'Add transit at every PoP?': '¿Añadir tránsito en todos los PoP?', 'Add': 'Añadir',
    'Open a location first.': 'Abre primero una ubicación.', 'Carriers': 'Operadores',
    'Spread your transit over several carriers: when one fails, the others must carry its traffic.': 'Reparte tu tránsito entre varios operadores: cuando uno cae, los demás tienen que llevar su tráfico.', 'Buyers': 'Compradores', 'Buyer': 'Comprador', 'Type': 'Tipo', 'Commit': 'Compromiso', '95th pct': 'Percentil 95',
    '$/Mbps': '$/Mbps', 'Bill': 'Factura', 'Ends': 'Termina', 'Breaches': 'Incumplimientos', 'No buyers here yet.': 'Aún no hay compradores aquí.',
    'High': 'Alto', 'Medium': 'Medio', 'Low': 'Bajo', 'None': 'Ninguno', 'needs a paid carrier': 'necesita un operador de pago', 'small market': 'mercado pequeño',
    'Biggest commit that signs by itself': 'Mayor compromiso que se firma solo', 'bigger buyers ask in the Inbox': 'los compradores más grandes piden en el Correo',
    'Profit per buyer': 'Beneficio por comprador', 'Estimated profit:': 'Beneficio estimado:',
    'Your list price': 'Tu precio de lista', 'Your transit costs': 'Tu coste de tránsito', 'Carrier costs': 'Costes de operador', 'Carrier ops': 'Operación de red', 'carrier costs': 'costes de operador',
    'Regional ISP': 'ISP regional', 'Hosting company': 'Empresa de hosting', 'Enterprise / campus': 'Empresa / campus', 'CDN / content network': 'CDN / red de contenidos',
    'outage': 'caída', 'congestion': 'congestión', 'did not renew after outages': 'no renovó tras las caídas', 'found a better price': 'encontró un precio mejor',
    'Transit sold:': 'Tránsito vendido:', 'Transit cancelled:': 'Tránsito cancelado:', 'Transit contract signed:': 'Contrato de tránsito firmado:',
    'Terminating our transit contract': 'Rescindimos nuestro contrato de tránsito', 'Transit contract renewed': 'Contrato de tránsito renovado', 'Transit contract ended': 'Contrato de tránsito terminado',
    'Looking forward to working with you.': 'Encantados de trabajar con vosotros.', 'IP transit buyers (requests, sign-ups, renewals)': 'Compradores de tránsito IP (peticiones, altas, renovaciones)',
    "That's above what we pay elsewhere. Our original offer stands.": 'Eso es más de lo que pagamos en otros sitios. Nuestra oferta original sigue en pie.',
    "Transit is a commodity for us, and another carrier quoted less. We're going with them.": 'Para nosotros el tránsito es un producto básico, y otro operador nos ofreció menos. Nos vamos con ellos.',
    'Transit profit': 'Beneficio del tránsito',
    'The policy sells from carrier hotels and your own facilities. Budget colos and green campuses draw few transit buyers, so selling stays off there unless you turn it on in their Sell tab.':
      'La política vende desde carrier hotels y tus propios datacenters. Los colos económicos y los campus verdes atraen pocos compradores de tránsito, así que allí no se vende salvo que lo actives en su pestaña Vender.',
    'Custom settings at this PoP.': 'Ajustes propios en este PoP.', 'Use the company policy': 'Usar la política de la empresa',
    'Follows the company policy on the Transit tab. Changing a value here makes it custom.': 'Sigue la política de la empresa de la pestaña Tránsito. Si cambias un valor aquí, pasa a tener ajustes propios.',
    'Follows the company policy on the Transit tab, where selling is off. Changing a value here makes it custom.': 'Sigue la política de la empresa de la pestaña Tránsito, donde la venta está apagada. Si cambias un valor aquí, pasa a tener ajustes propios.',
    'New carriers win few buyers: ISPs trust you more after a year of selling. Buyers pick PoPs in big markets, in carrier hotels, with 3+ upstream carriers (an IX port helps) and a good reputation. Where you sell, small buyers sign at your list price; elsewhere they ask in the Inbox, and big 10-100 Gbps buyers always do. Contracts run 12-36 months, billed at the 95th percentile.':
      'Los operadores nuevos consiguen pocos compradores: los ISP confían más en ti tras un año vendiendo. Los compradores eligen PoP en mercados grandes, en carrier hotels, con 3 o más operadores (un puerto IX ayuda) y buena reputación. Donde vendes, los compradores pequeños firman a tu precio de lista; en el resto piden en el Correo, y los grandes de 10-100 Gbps siempre lo hacen. Los contratos duran 12-36 meses y se facturan al percentil 95.',
  },
  pat: {
    'Sales minus carrier costs and the transit your buyers\' traffic uses at ~{}. SLA credits not included.': 'Ventas menos costes de carrier y el tránsito que usa el tráfico de tus compradores a ~{0}. Sin contar créditos SLA.',
    'Follows the company policy on the Transit tab. Selling stays off in this {}: it draws few transit buyers for the same {}/mo of edge routers. Turn it on here if you want it. Changing a value here makes it custom.':
      'Sigue la política de la empresa de la pestaña Tránsito. En este {0} no se vende: atrae pocos compradores de tránsito por los mismos {1}/mes de routers de borde. Actívalo aquí si lo quieres. Si cambias un valor aquí, pasa a ser propio.',
    'Follows the company policy on the Transit tab, where selling is off. Selling stays off in this {}: it draws few transit buyers for the same {}/mo of edge routers. Turn it on here if you want it. Changing a value here makes it custom.':
      'Sigue la política de la empresa de la pestaña Tránsito, donde la venta está desactivada. En este {0} no se vende: atrae pocos compradores de tránsito por los mismos {1}/mes de routers de borde. Actívalo aquí si lo quieres. Si cambias un valor aquí, pasa a ser propio.',
    'At your list price, with traffic at {#}% of the commit, after transit and the router port. Edge routers and SLA credits not included.':
      'A tu precio de lista, con tráfico al {0}% del compromiso, tras el tránsito y el puerto del router. Sin contar los routers de borde ni los créditos de SLA.',
    'with their traffic at {} of the commit, after your transit and the router port': 'con su tráfico al {0} del compromiso, tras tu tránsito y el puerto del router',
    'ISPs, hosts and companies buy transit at {} on 12-36 month contracts, billed at the 95th percentile. They rarely use their whole commit, so you can sell more than you have, but a congested or offline PoP owes SLA credits, and {#} breaches in a term lose the buyer.':
      'ISPs, hosts y empresas compran tránsito en {0} con contratos de 12-36 meses, facturados al percentil 95. Casi nunca usan todo su compromiso, así que puedes vender más del que tienes, pero un PoP congestionado o caído debe créditos de SLA, y con {1} incumplimientos en un plazo pierdes al comprador.',
    '{#}% of transit': '{0}% del tránsito', '{#}% of the local market': '{0}% del mercado local', '{} / {} Gbps': '{0} / {1} Gbps', '{} Gbps': '{0} Gbps', '{}/mo': '{0}/mes',
    '{} · Custom': '{0} · Propia', '{} · Policy': '{0} · Política', '{#} carrier(s): buyers want {#}': '{0} operador(es): los compradores quieren {1}',
    "{}: few carriers' customers here": '{0}: aquí hay pocos clientes de operadores', '~{}/Mbps of capacity': '~{0}/Mbps de capacidad',
    '{#} Gbps committed · {#} Gbps used ·': '{0} Gbps comprometidos · {1} Gbps usados ·', 'Sold {#} Gbps to {#} buyer(s) ·': 'Vendidos {0} Gbps a {1} comprador(es) ·',
    '{}/mo: edge routers {} + {#} port(s)': '{0}/mes: routers de borde {1} + {2} puerto(s)',
    '(edge routers {}/mo at each PoP that sells, a port per buyer)': '(routers de borde {0}/mes en cada PoP que vende, un puerto por comprador)',
    '{} PoP(s) use custom settings.': '{0} PoP con ajustes propios.', '+{#} Gbps · {}/mo': '+{0} Gbps · {1}/mes', 'Building up: {}': 'Ganando alcance: {0}',
    'One unit of the cheapest carrier per Gbps at each of {#} PoP(s): +{}/mo in total.': 'Una unidad del operador más barato por Gbps en cada uno de {0} PoP: +{1}/mes en total.',
    // Inbox requests
    'Transit request: {#} Gbps in {}': 'Petición de tránsito: {0} Gbps en {1}', 'New transit customer: {#} Gbps in {}': 'Nuevo cliente de tránsito: {0} Gbps en {1}',
    'Carriers in {}': 'Operadores en {0}', 'A PoP in {}': 'Un PoP en {0}', 'day {#}': 'día {0}', '{#} Gbps of spare transit for their traffic: you have {#}': '{0} Gbps de tránsito libre para su tráfico: tienes {1}',
    '{#} paid upstream carriers: you have {#}': '{0} operadores de pago: tienes {1}', '{#} Gbps at {}, market {} for this size.': '{0} Gbps a {1}, mercado {2} para este tamaño.',
    'Ask for +{#}%': 'Pedir +{0}%',
    "We're {} ({}). We need {#} Gbps of IP transit in {}, billed at the 95th percentile. We expect to use about {#}% of it at first, growing with our traffic.":
      'Somos {0} ({1}). Necesitamos {2} Gbps de tránsito IP en {3}, facturados al percentil 95. Al principio esperamos usar cerca del {4}%, y crecerá con nuestro tráfico.',
    '- At least {#} upstream carriers at your PoP': '- Al menos {0} operadores en tu PoP',
    'We can pay {#}/Mbps ({}/mo at our commit) on a {#}-month contract. Please answer by day {#}.': 'Podemos pagar {0}/Mbps ({1}/mes con nuestro compromiso) con un contrato de {2} meses. Responded antes del día {3}.',
    'We signed up for {#} Gbps of IP transit in {} at {#}/Mbps ({}/mo) for {#} months, billed at the 95th percentile.': 'Contratamos {0} Gbps de tránsito IP en {1} a {2}/Mbps ({3}/mes) durante {4} meses, facturados al percentil 95.',
    'Our transit contract in {} has ended and we found a better price elsewhere. Thanks.': 'Nuestro contrato de tránsito en {0} ha terminado y encontramos un precio mejor en otro sitio. Gracias.',
    'Our transit contract in {} has ended and we had too many outages to renew. Thanks.': 'Nuestro contrato de tránsito en {0} ha terminado y tuvimos demasiadas caídas para renovar. Gracias.',
    'We renewed our transit in {} for {#} months at {#}/Mbps.': 'Renovamos nuestro tránsito en {0} durante {1} meses a {2}/Mbps.',
    'We renewed our transit in {} for {#} months at {#}/Mbps and moved up from {#} to {#} Gbps: our traffic outgrew the old commit.':
      'Renovamos nuestro tránsito en {0} durante {1} meses a {2}/Mbps y subimos de {3} a {4} Gbps: nuestro tráfico superó el compromiso anterior.',
    "That's {#} SLA breaches in {} this term. Under the chronic outage clause we are ending our contract now.": 'Van {0} incumplimientos del SLA en {1} en este plazo. Por la cláusula de caídas crónicas rescindimos el contrato ya.',
    'Fine, we can do {} ({}/mo). The offer in the first email is updated.': 'Vale, podemos pagar {0} ({1}/mes). La oferta del primer correo queda actualizada.',
    // log
    '{}: transit SLA breach ({}),': '{0}: incumplimiento del SLA de tránsito ({1}),', '{} in credits to {#} buyer(s).': '{0} en créditos a {1} comprador(es).',
    '{} buys {#} Gbps in {} for {#} months.': '{0} compra {1} Gbps en {2} durante {3} meses.', '{} left {} ({}).': '{0} se fue de {1} ({2}).',
    '{#} SLA breaches this term': '{0} incumplimientos del SLA en este plazo', '{}, {#} Gbps in {} for {#} months.': '{0}, {1} Gbps en {2} durante {3} meses.',
  },
});

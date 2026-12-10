// Spanish: Tier 2 carrier stage (selling IP transit). Format: see js/core/i18n.js.
addLang('es', 'Español', {
  exact: {
    'Sell': 'Vender', 'Sell IP transit': 'Vender tránsito IP', 'Selling IP transit': 'Venta de tránsito IP', 'Sell up to': 'Vender hasta', 'Your price': 'Tu precio', 'Market price': 'Precio de mercado',
    'Sold': 'Vendido', 'Free transit': 'Tránsito libre', 'Buyer': 'Comprador', 'Commit': 'Compromiso', 'Pays': 'Paga', 'Market': 'Mercado', 'No buyers here yet.': 'Aún no hay compradores aquí.',
    'Transit sold:': 'Tránsito vendido:', 'Transit cancelled:': 'Tránsito cancelado:',
    // company-wide sales on the Transit tab (js/ui/tsales.js)
    'IP transit sales': 'Ventas de tránsito IP', 'Selling': 'Venta', 'On at every PoP': 'Activa en todos los PoP', 'Off': 'Apagada',
    'Stop selling': 'Dejar de vender', 'Sell at every PoP': 'Vender en todos los PoP', 'Keep free for your servers': 'Reservar para tus servidores', 'Price': 'Precio',
    'Use policy': 'Usar política', 'Use the policy everywhere': 'Usar la política en todos', 'Policy': 'Política', 'Custom': 'Propia',
    'PoP': 'PoP', 'Transit used': 'Tránsito usado', 'Sold / cap': 'Vendido / tope', '$/Mbps': '$/Mbps', 'Revenue': 'Ingresos', 'Settings': 'Ajustes', 'Add transit': 'Añadir tránsito',
    'Add transit at every PoP': 'Añadir tránsito en todos los PoP', 'Add transit at every PoP?': '¿Añadir tránsito en todos los PoP?', 'Add': 'Añadir', 'Open a location first.': 'Abre primero una ubicación.',
    'ISPs and hosts buy transit at every PoP that sells it. The policy covers every PoP without custom settings (set those in the Map\'s Sell tab). Your cap at each PoP grows with its transit: buy more transit to sell more.':
      'ISPs y hosts compran tránsito en cada PoP que lo vende. La política cubre todos los PoP sin ajustes propios (esos se cambian en la pestaña Vender del mapa). Tu tope en cada PoP crece con su tránsito: compra más tránsito para vender más.',
    'Custom settings at this PoP.': 'Ajustes propios en este PoP.', 'Use the company policy': 'Usar la política de la empresa',
    'Follows the company policy on the Transit tab. Changing a value here makes it custom.': 'Sigue la política de la empresa de la pestaña Tránsito. Si cambias un valor aquí, pasa a tener ajustes propios.',
    'Follows the company policy on the Transit tab, where selling is off. Changing a value here makes it custom.': 'Sigue la política de la empresa de la pestaña Tránsito, donde la venta está apagada. Si cambias un valor aquí, pasa a tener ajustes propios.',
  },
  pat: {
    'Carriers and ISPs buy transit from you at {}. Every Gbps you sell uses your own transit here, so keep room for your servers. Price over the market and buyers stay away or leave.':
      'Carriers e ISPs te compran tránsito en {0}. Cada Gbps que vendes usa tu propio tránsito aquí, así que deja sitio para tus servidores. Si cobras por encima del mercado, los compradores no vienen o se van.',
    '${}/Mbps': '${0}/Mbps', '${}/Mbps · you pay ~${}/Mbps': '${0}/Mbps · tú pagas ~${1}/Mbps', '{} Gbps': '{0} Gbps', '{} Gbps · {}/mo': '{0} Gbps · {1}/mes', '{} Gbps {}': '{0} Gbps {1}', '{} Gbps': '{0} Gbps',
    '{#}% of transit': '{0}% del tránsito', '{#}% of each local market': '{0}% de cada mercado local', '{} / {} Gbps': '{0} / {1} Gbps', '{}/mo': '{0}/mes',
    '(cost ${})': '(coste ${0})', '{} PoP(s) use custom settings.': '{0} PoP con ajustes propios.', '+{#} Gbps · {}/mo': '+{0} Gbps · {1}/mes',
    'One unit of the cheapest carrier per Gbps at each of {#} PoP(s): +{}/mo in total.': 'Una unidad del operador más barato por Gbps en cada uno de {0} PoP: +{1}/mes en total.',
    '{} buys {} Gbps in {}.': '{0} compra {1} Gbps en {2}.', '{} left {}.': '{0} se fue de {1}.',
  },
});

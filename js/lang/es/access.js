// Spanish: glossary, accessibility, stage tips, sharing, sandbox and chart toggles. Format: see js/core/i18n.js.
addLang('es', 'Español', {
  exact: {
    'Power usage effectiveness: everything a facility draws divided by what the servers use. 1.1 is excellent, 2.0 means half the power goes to cooling and losses. It multiplies your power bill.':
      'Power usage effectiveness: todo lo que consume una instalación dividido entre lo que usan los servidores. 1,1 es excelente, 2,0 significa que la mitad de la energía se va en refrigeración y pérdidas. Multiplica tu factura de luz.',
    'How carriers bill bandwidth: they sample your traffic every 5 minutes for a month, drop the top 5% and bill the highest remaining sample. Short spikes are free, steady load is not.':
      'Cómo facturan el ancho de banda los operadores: miden tu tráfico cada 5 minutos durante un mes, descartan el 5% más alto y facturan la mayor muestra restante. Los picos cortos son gratis, la carga constante no.',
    'Autonomous System Number: your network\'s ID on the internet. You need one from a registry to announce your own IP blocks with BGP.':
      'Autonomous System Number: el identificador de tu red en internet. Necesitas uno de un registro para anunciar tus propios bloques de IP con BGP.',
    'Private network interconnect: a direct cable between your network and another one, instead of going through a public exchange (IX). Cheaper per Gbps at volume, and more stable.':
      'Private network interconnect: un cable directo entre tu red y otra, en vez de pasar por un punto de intercambio público (IX). Más barato por Gbps a volumen y más estable.',
    'Border Gateway Protocol: how networks tell each other which IP blocks they can reach. It needs your own ASN and a router that holds the full routing table.':
      'Border Gateway Protocol: cómo se cuentan las redes entre sí qué bloques de IP alcanzan. Necesita tu propio ASN y un router que guarde la tabla de rutas completa.',
    'Resource Public Key Infrastructure: a signature that proves you own your IP blocks, so neighbours reject forged routes (route leaks and hijacks).':
      'Resource Public Key Infrastructure: una firma que prueba que tus bloques de IP son tuyos, para que los vecinos rechacen rutas falsas (fugas y secuestros de rutas).',
    'Service level agreement: your uptime promise. When an outage breaks it, customers get credits, a share of the monthly fee back.':
      'Service level agreement: tu promesa de disponibilidad. Si una caída la rompe, los clientes reciben créditos: parte de la cuota mensual.',
    'Internet exchange: a shared switch where many networks peer. One port reaches lots of networks for a flat monthly fee.':
      'Internet exchange: un conmutador compartido donde muchas redes hacen peering. Un puerto llega a muchas redes por una cuota mensual fija.',
    'Glossary': 'Glosario', 'Real-world terms': 'Términos del mundo real', 'Colour-blind palette': 'Paleta para daltonismo',
    'Share summary': 'Compartir resumen', 'Copy a short summary of this run': 'Copia un resumen corto de esta partida',
    'Run summary': 'Resumen de la partida', 'Copy this text:': 'Copia este texto:', 'Run summary copied to the clipboard': 'Resumen copiado al portapapeles',
    'Game type': 'Tipo de partida', 'Normal game': 'Partida normal', 'Sandbox: unlimited money, no bankruptcy': 'Sandbox: dinero ilimitado, sin quiebra',
    'Show 24 months': 'Ver 24 meses', 'Show 12 months': 'Ver 12 meses', 'Every category is switched off.': 'Todas las categorías están desactivadas.',
    'Rented Dedicated: your own company': 'Dedicado alquilado: tu propia empresa',
    'You left the reseller marketplace. Register a domain and build a website in Business: without one you get 40% fewer sign-ups. The Website, Team log and Risk and legal pages are open now, and you can rent whole dedicated machines in Servers.':
      'Has dejado el mercado de reventa. Registra un dominio y crea una web en Negocio: sin ella consigues un 40% menos de altas. Las páginas Web, Registro del equipo y Riesgo y legal ya están abiertas, y en Servidores puedes alquilar máquinas dedicadas enteras.',
    'Colocation: racks and IP addresses': 'Colocation: racks y direcciones IP',
    'You can build your own servers and rent racks in a datacenter: you pay a rack fee, power per kWh (the facility PUE multiplies it) and the transit that carries your traffic. Keep spare parts in Inventory. The IP addresses and IP market pages open too: customers need IPs, and your own ASN and BGP come later.':
      'Puedes montar tus propios servidores y alquilar racks en un datacenter: pagas la cuota del rack, la electricidad por kWh (el PUE de la instalación la multiplica) y el tránsito que lleva tu tráfico. Guarda repuestos en Inventario. También se abren las páginas de direcciones IP y mercado de IP: los clientes necesitan IPs, y tu propio ASN y BGP llegan después.',
    'Datacenter Operator: your own facilities': 'Operador de datacenter: tus propias instalaciones',
    'Build or lease whole facilities and lay private cables between your locations on the Map. A facility has fixed costs and cooling limits, so fill it before you expand. Redundant power and a good ASN-plus-BGP setup keep outages away from your SLA credits.':
      'Construye o alquila instalaciones enteras y tiende cables privados entre tus ubicaciones en el Mapa. Una instalación tiene costes fijos y límites de refrigeración: llénala antes de ampliar. La energía redundante y una buena configuración de ASN y BGP evitan que las caídas te cuesten créditos de SLA.',
    'Tier 2 Carrier: sell IP transit': 'Carrier de nivel 2: vende tránsito IP',
    'Open the Transit page: you buy IP transit and peering, and now you can sell it to ISPs and hosts from your own locations. Carriers bill your 95th percentile, so watch peaks. Selling more than your commit is the margin and the risk.':
      'Abre la página Tránsito: compras tránsito IP y peering, y ahora puedes venderlo a ISPs y hosts desde tus propias ubicaciones. Los operadores facturan tu percentil 95, así que vigila los picos. Vender más de lo comprometido es el margen y el riesgo.',
  },
  pat: {
    'Revenue and costs, last {#} months': 'Ingresos y costes, últimos {0} meses',
  },
});

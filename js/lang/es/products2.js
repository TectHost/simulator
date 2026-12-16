// Spanish: dedicated rentals, monitoring, SLA stance, hazards, VPS. Format: see js/core/i18n.js.
addLang('es', 'Español', {
  exact: {
    'VPS': 'VPS', 'SSD + CPU score 70+ + 32 GB+': 'SSD + puntuación CPU 70+ + 32 GB+', 'Dedicated rentals': 'Alquiler de dedicados', 'Monitoring': 'Monitorización',
    'Monitoring tools': 'Herramientas de monitorización', 'Contract SLAs': 'SLA de contratos', 'Regional hazards': 'Riesgos regionales',
    'Lease out': 'Alquilar', 'Take back': 'Recuperar', 'idle': 'libre', 'rented': 'alquilado', 'listed, looking for a renter': 'publicado, buscando inquilino',
    'No idle servers: only servers with no customers can be leased.': 'No hay servidores libres: solo se alquilan los que no tienen clientes.',
    'shorter.': 'más cortas.', 'No tools': 'Sin herramientas', 'IPMI console': 'Consola IPMI', 'Remote KVM + alerts': 'KVM remoto + alertas', 'Full monitoring suite': 'Suite de monitorización completa',
    'A technician drives out to look.': 'Un técnico tiene que ir a mirarlo.', 'Out-of-band console and power control on every server.': 'Consola fuera de banda y control de energía en cada servidor.',
    'KVM over IP, uptime probes and pager alerts.': 'KVM por IP, sondas de disponibilidad y alertas al móvil.', 'Metrics, tracing and an on-call rota: faults are found in minutes.': 'Métricas, trazas y guardias: los fallos se encuentran en minutos.',
    'Switch': 'Cambiar', 'Accept': 'Aceptar', 'No SLAs': 'Sin SLA', 'Active': 'Activo',
    'regional grid blackout': 'apagón regional de la red', 'flood': 'inundación', 'earthquake': 'terremoto',
    'Remote consoles and alerts find faults sooner. Outages last': 'Las consolas remotas y las alertas encuentran los fallos antes. Las caídas duran',
    'Pick the highest promise you accept.': 'Elige la promesa más alta que aceptas.', 'No locations yet.': 'Aún no hay ubicaciones.',
  },
  pat: {
    '{#}% a year': '{0}% al año', 'Up to {#}%': 'Hasta {0}%', '+{#}% price · {#}% credit per outage': '+{0}% de precio · {1}% de abono por caída',
    'plain contracts, {#}% credit per outage': 'contratos normales, {0}% de abono por caída', '{} · {#}% outage time · {}': '{0} · {1}% menos de tiempo de caída · {2}',
    'free · -{#}% outage time · {}': 'gratis · -{0}% de tiempo de caída · {1}', '{}/mo · -{#}% outage time · {}': '{0}/mes · -{1}% de tiempo de caída · {2}',
    'Lease a whole idle server to one renter at a flat fee, like OVH or Hetzner. It leaves your game plans until you take it back. A renter takes about {#} days to find and stays for about {#} months.':
      'Alquila un servidor entero libre a un inquilino por una cuota fija, como OVH o Hetzner. Sale de tus planes de juego hasta que lo recuperes. Encontrar inquilino tarda unos {0} días y se queda unos {1} meses.',
    '{#} rented now: {}/mo': '{0} alquilados ahora: {1}/mes',
    '; they have saved you {#} hours offline so far': '; te han ahorrado {0} horas sin servicio hasta ahora',
    'Business clients ask for an uptime promise: they pay a premium, but every outage at their location credits part of their month, and the location needs that uptime over its last year (best of yours now: {#}%). Pick the highest promise you accept.':
      'Los clientes de empresa piden una promesa de disponibilidad: pagan un extra, pero cada caída en su ubicación abona parte del mes, y la ubicación necesita esa disponibilidad en su último año (la mejor tuya ahora: {0}%). Elige la promesa más alta que aceptas.',
    'Floods, earthquakes and grid blackouts take a whole location offline for days. Redundant power absorbs blackouts; insurance pays {#}% of the equipment lost; offsite backups restore customers elsewhere.':
      'Inundaciones, terremotos y apagones de la red dejan una ubicación entera sin servicio durante días. La energía redundante absorbe los apagones; el seguro paga el {0}% del equipo perdido; las copias externas restauran clientes en otro sitio.',
    'day {#}: {} in {}, {#}h offline': 'día {0}: {1} en {2}, {3} h sin servicio', ', {} lost': ', {0} perdidos',
    '{} leased for {}/mo.': '{0} alquilado por {1}/mes.', 'the renter left {}. It is back on the market.': 'el inquilino dejó {0}. Vuelve a estar en el mercado.',
    'Dedicated rental: {}': 'Alquiler de dedicado: {0}', 'Dedicated rental ended: {}': 'Alquiler de dedicado terminado: {0}',
    '{}: {}! Offline for {}h{}.': '{0}: ¡{1}! Sin servicio {2} h{3}.', ', {} of equipment lost': ', {0} de equipo perdido', ' (insurance paid {})': ' (el seguro pagó {0})',
    'the {} in {}': 'el/la {0} en {1}', '{}: {}, but your {} kept every server running.': '{0}: {1}, pero tu {2} mantuvo todos los servidores en marcha.',
  },
});

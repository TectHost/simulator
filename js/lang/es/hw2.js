// Spanish: switches, generador, reconstrucción RAID, bladas, ECC y copias frías. Format: see js/core/i18n.js.
addLang('es', 'Español', {
  exact: {
    'Switches, faults and storage': 'Switches, fallos y almacenamiento', 'Rack switches': 'Switches de rack', 'Generator': 'Generador', 'This build': 'Esta construcción',
    'Storage tiers': 'Niveles de almacenamiento', 'Backups on': 'Copias en', 'Cold HDD pool': 'Pool HDD frío', 'Hot storage': 'Almacenamiento caliente',
    '1G switch': 'Switch 1G', '10G switch': 'Switch 10G', 'Redundant 25G pair': 'Pareja redundante 25G', 'needs a backup service': 'necesita un servicio de copias',
    ' · a pair covers a failure': ' · la pareja cubre un fallo', ' · no ECC: twice the faults of an ECC build': ' · sin ECC: el doble de fallos que con ECC',
    ' · blade node: 4 servers in 2U share the PSUs, 1.5x the faults and no spare PSU': ' · nodo blade: 4 servidores en 2U comparten fuentes, 1,5x los fallos y sin fuente de repuesto',
    '2U 4-node chassis (shared PSUs)': 'Chasis 2U de 4 nodos (fuentes compartidas)',
    'Xeon E-2488 (2U4N node)': 'Xeon E-2488 (nodo 2U4N)', 'EPYC 4584PX (2U4N node)': 'EPYC 4584PX (nodo 2U4N)',
  },
  pat: {
    '{}/mo for {#} rack(s) · {#}% a year a switch dies and the rack is offline for a day': '{0}/mes por {1} rack(s) · {2}% al año un switch muere y el rack queda un día caído',
    'about {#}% faults a year · no ECC: twice the faults of an ECC build': 'unos {0}% de fallos al año · sin ECC: el doble de fallos que con ECC',
    'Rebuilding mirror: {#} h': 'Reconstruyendo el espejo: {0} h', '{} each': '{0} cada uno',
    'Test run {}': 'Prueba {0}', '{}/mo for {#} rack(s)': '{0}/mes por {1} rack(s)',
    ' · {#}% a year a switch dies and the rack is offline for a day': ' · {0}% al año un switch muere y el rack queda un día caído',
    'fuel and upkeep {}/mo · last test {#} days ago · fails to start {#}%': 'combustible y mantenimiento {0}/mes · última prueba hace {1} días · no arranca el {2}%',
    'about {#}% faults a year': 'unos {0}% de fallos al año',
    ' (non-ECC would be {#}%) · ECC RAM costs {} more': ' (sin ECC serían {0}%) · la RAM ECC cuesta {1} más',
    'cold costs {#}% of the price, a restore costs {#} more reputation': 'el frío cuesta el {0}% del precio, una restauración cuesta {1} de reputación más',
    '{} {}/TB': '{0} {1}/TB',
    '{} {}/TB · {} {}/TB · {} {}/TB · {} {}/TB': '{0} {1}/TB · {2} {3}/TB · {4} {5}/TB · {6} {7}/TB',
  },
});

import { MessageTemplate, MessageType, TemplateLanguage } from '../types/messageTemplates.types';

const DEFAULT_TEMPLATES: MessageTemplate[] = [
  // ─── JavaScript ─────────────────────────────────────────────────
  {
    id: 'def-js-pppoe',
    name: 'Auto-Config PPPoE',
    type: 'SetParameterValues',
    protocol: 'CWMP',
    language: 'javascript',
    description: 'Detecta novo CPE e aplica credenciais PPPoE + VLAN do assinante automaticamente.',
    isDefault: true,
    payload: `// Auto-Config PPPoE
// Aplica credenciais PPPoE e VLAN quando um novo CPE é detectado

var deviceId = env.DEVICE_ID;
var pppoeUser = env.PPPOE_USER || "cliente@" + deviceId.slice(-6);
var pppoePass = env.PPPOE_PASS || generatePassword(12);
var vlanId = env.VLAN_ID || "100";

log("INFO", "Configurando PPPoE para dispositivo: " + deviceId);

set("Device.PPP.Interface.1.Enable", true);
set("Device.PPP.Interface.1.Username", pppoeUser);
set("Device.PPP.Interface.1.Password", pppoePass);
set("Device.IP.Interface.1.VLANID", parseInt(vlanId));
set("Device.IP.Interface.1.Enable", true);

log("INFO", "PPPoE configurado: usuario=" + pppoeUser + " vlan=" + vlanId);`
  },
  {
    id: 'def-js-wifi-scheduler',
    name: 'Agendador WiFi',
    type: 'SetParameterValues',
    protocol: 'CWMP',
    language: 'javascript',
    description: 'Liga/desliga rádios WiFi em horários programados para economia de energia.',
    isDefault: true,
    payload: `// Agendador WiFi
// Liga WiFi 2.4GHz às 06h e desliga às 23h

var hour = new Date().getHours();
var enable = hour >= 6 && hour < 23;

log("INFO", "WiFi scheduler: hora=" + hour + " enable=" + enable);

set("Device.WiFi.Radio.1.Enable", enable);
set("Device.WiFi.Radio.2.Enable", enable);

if (enable) {
  set("Device.WiFi.SSID.1.SSID", env.SSID || "MinhaRede");
  log("INFO", "WiFi ligado");
} else {
  log("INFO", "WiFi desligado (horario noturno)");
}`
  },
  {
    id: 'def-js-firmware-scan',
    name: 'Varredura de Firmware',
    type: 'GetParameterValues',
    protocol: 'CWMP',
    language: 'javascript',
    description: 'Coleta versão de firmware de todos os dispositivos e registra no log.',
    isDefault: true,
    payload: `// Varredura de Firmware
// Coleta versao de firmware de todos os dispositivos

var devices = getAllDevices();
var summary = [];

for (var i = 0; i < devices.length; i++) {
  var dev = devices[i];
  var fw = dev.get("Device.DeviceInfo.SoftwareVersion") || "N/A";
  var model = dev.get("Device.DeviceInfo.ModelName") || "N/A";
  var sn = dev.get("Device.DeviceInfo.SerialNumber") || dev.id;

  summary.push({ serial: sn, model: model, firmware: fw });
  log("INFO", sn + " | " + model + " | firmware: " + fw);
}

log("REPORT", "Total de dispositivos: " + summary.length);`
  },
  {
    id: 'def-js-auto-backup',
    name: 'Backup Automático',
    type: 'GetParameterValues',
    protocol: 'CWMP',
    language: 'javascript',
    description: 'Exporta configuração completa dos dispositivos para arquivo no ACS.',
    isDefault: true,
    payload: `// Backup Automático
// Exporta configuracao completa do dispositivo para o ACS

var deviceId = env.DEVICE_ID;
var params = [
  "Device.DeviceInfo.",
  "Device.IP.Interface.",
  "Device.WiFi.Radio.",
  "Device.PPP.Interface.",
  "Device.ManagementServer."
];

log("INFO", "Iniciando backup do dispositivo: " + deviceId);

for (var p = 0; p < params.length; p++) {
  var values = get(params[p]);
  log("BACKUP", params[p] + " => " + JSON.stringify(values));
}

log("INFO", "Backup concluido para: " + deviceId);`
  },
  {
    id: 'def-js-optical-reset',
    name: 'Reset Óptico Automático',
    type: 'Reboot',
    protocol: 'CWMP',
    language: 'javascript',
    description: 'Reinicia ONU automaticamente quando o sinal óptico cai abaixo do limiar.',
    isDefault: true,
    payload: `// Reset Optico Automatico
// Reinicia ONU se sinal optico ficar critico por mais de 5 minutos

var signalPower = get("Device.Optical.SignalPower");
var threshold = env.SIGNAL_THRESHOLD || -27;
var cooldownKey = "lastOpticalReboot";
var lastReboot = parseInt(get(cooldownKey) || "0");
var now = Math.floor(Date.now() / 1000);

if (signalPower !== null && signalPower < threshold) {
  var minutesSinceReboot = (now - lastReboot) / 60;

  if (minutesSinceReboot > 30) {
    log("WARN", "Sinal optico critico: " + signalPower + "dBm. Reiniciando...");
    set(cooldownKey, String(now));
    reboot("otico-" + now);
  } else {
    log("INFO", "Sinal optico baixo (" + signalPower + "dBm), aguardando cooldown");
  }
} else {
  log("DEBUG", "Sinal optico normal: " + signalPower + "dBm");
}`
  },
  {
    id: 'def-js-mass-provision',
    name: 'Provisionamento em Massa',
    type: 'AddObject',
    protocol: 'CWMP',
    language: 'javascript',
    description: 'Cria interfaces VLAN para lote de novos assinantes automaticamente.',
    isDefault: true,
    payload: `// Provisionamento em Massa
// Cria interfaces VLAN para novos assinantes

var deviceId = env.DEVICE_ID;
var vlanId = env.VLAN_ID || "100";
var interfaceName = env.IFACE_NAME || "iptv";

log("INFO", "Provisionando dispositivo: " + deviceId + " vlan=" + vlanId);

// Cria interface
var objPath = "Device.IP.Interface.";
var instance = addObject(objPath);

if (instance > 0) {
  var iface = objPath + instance + ".";
  set(iface + "Enable", true);
  set(iface + "Name", interfaceName);
  set(iface + "VLANID", parseInt(vlanId));

  log("INFO", "Interface " + iface + " criada com VLAN " + vlanId);
} else {
  log("ERROR", "Falha ao criar interface no dispositivo: " + deviceId);
}`
  },

  // ─── JSON ────────────────────────────────────────────────────────
  {
    id: 'def-json-wifi-config',
    name: 'Configurar WiFi 2.4GHz',
    type: 'Set',
    protocol: 'USP',
    language: 'json',
    description: 'Define SSID e senha da rede WiFi 2.4GHz via parâmetros USP.',
    isDefault: true,
    payload: JSON.stringify({
      "Device.WiFi.Radio.1.Enable": true,
      "Device.WiFi.Radio.1.Name": "2.4GHz",
      "Device.WiFi.SSID.1.SSID": "{{ssid}}",
      "Device.WiFi.SSID.1.Enable": true,
      "Device.WiFi.AccessPoint.1.Security.KeyPassphrase": "{{password}}",
      "Device.WiFi.AccessPoint.1.Security.ModeEnabled": "WPA2-Personal"
    }, null, 2)
  },
  {
    id: 'def-json-vlan',
    name: 'Configurar VLAN',
    type: 'Set',
    protocol: 'USP',
    language: 'json',
    description: 'Define VLAN ID na interface WAN do dispositivo.',
    isDefault: true,
    payload: JSON.stringify({
      "Device.IP.Interface.1.VLANID": "{{vlan_id}}",
      "Device.IP.Interface.1.Enable": true,
      "Device.IP.Interface.1.IPv4Address.1.Enable": true,
      "Device.IP.Interface.1.IPv4Address.1.AddressingType": "DHCP"
    }, null, 2)
  },
  {
    id: 'def-json-dns',
    name: 'Definir DNS',
    type: 'Set',
    protocol: 'USP',
    language: 'json',
    description: 'Configura servidores DNS primário e secundário no dispositivo.',
    isDefault: true,
    payload: JSON.stringify({
      "Device.DNS.Client.Server.1": "8.8.8.8",
      "Device.DNS.Client.Server.2": "8.8.4.4",
      "Device.DNS.Client.Enable": true
    }, null, 2)
  },
  {
    id: 'def-json-optical-signal',
    name: 'Coletar Sinal Óptico',
    type: 'Get',
    protocol: 'USP',
    language: 'json',
    description: 'Solicita leitura da potência do sinal óptico e temperatura da ONU.',
    isDefault: true,
    payload: JSON.stringify({
      "param_paths": [
        "Device.Optical.SignalPower",
        "Device.Optical.Temperature",
        "Device.Optical.LaserBiasCurrent",
        "Device.Optical.Voltage"
      ]
    }, null, 2)
  },
  {
    id: 'def-json-tr069-disable',
    name: 'Desabilitar TR-069 Temporário',
    type: 'Set',
    protocol: 'USP',
    language: 'json',
    description: 'Desabilita o gerenciamento TR-069/ USP temporariamente para manutenção.',
    isDefault: true,
    payload: JSON.stringify({
      "Device.ManagementServer.EnableCWMP": false,
      "Device.ManagementServer.PeriodicInformEnable": false,
      "Device.ManagementServer.PeriodicInformInterval": 0
    }, null, 2)
  },

  // ─── XML (CWMP) ──────────────────────────────────────────────────
  {
    id: 'def-xml-reboot',
    name: 'Reboot via CWMP',
    type: 'Reboot',
    protocol: 'CWMP',
    language: 'xml',
    description: 'Reinicia o dispositivo remotamente usando CWMP Reboot RPC.',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope
  xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/"
  xmlns:xsd="http://www.w3.org/2001/XMLSchema"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body>
    <cwmp:Reboot>
      <CommandKey>reboot-{{timestamp}}</CommandKey>
    </cwmp:Reboot>
  </soap:Body>
</soap:Envelope>`
  },
  {
    id: 'def-xml-set-vlan',
    name: 'Set VLAN via CWMP',
    type: 'SetParameterValues',
    protocol: 'CWMP',
    language: 'xml',
    description: 'Configura a VLAN da interface WAN via CWMP SetParameterValues.',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope
  xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/"
  xmlns:xsd="http://www.w3.org/2001/XMLSchema"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body>
    <cwmp:SetParameterValues>
      <ParameterList soapenc:arrayType="cwmp:ParameterValueStruct[2]">
        <ParameterValueStruct>
          <Name>Device.IP.Interface.1.VLANID</Name>
          <Value xsi:type="xsd:unsignedInt">{{vlan_id}}</Value>
        </ParameterValueStruct>
        <ParameterValueStruct>
          <Name>Device.IP.Interface.1.Enable</Name>
          <Value xsi:type="xsd:boolean">1</Value>
        </ParameterValueStruct>
      </ParameterList>
    </cwmp:SetParameterValues>
  </soap:Body>
</soap:Envelope>`
  },
  {
    id: 'def-xml-get-info',
    name: 'Get Device Info',
    type: 'GetParameterValues',
    protocol: 'CWMP',
    language: 'xml',
    description: 'Solicita informações completas do dispositivo via CWMP.',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope
  xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/"
  xmlns:xsd="http://www.w3.org/2001/XMLSchema"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body>
    <cwmp:GetParameterValues>
      <ParameterNames soapenc:arrayType="xsd:string[4]">
        <string>Device.DeviceInfo.Manufacturer</string>
        <string>Device.DeviceInfo.ModelName</string>
        <string>Device.DeviceInfo.SoftwareVersion</string>
        <string>Device.DeviceInfo.SerialNumber</string>
      </ParameterNames>
    </cwmp:GetParameterValues>
  </soap:Body>
</soap:Envelope>`
  },
  {
    id: 'def-xml-wifi-config',
    name: 'Configurar WiFi SSID',
    type: 'SetParameterValues',
    protocol: 'CWMP',
    language: 'xml',
    description: 'Altera o SSID e senha da rede WiFi 2.4GHz via CWMP.',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope
  xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/"
  xmlns:xsd="http://www.w3.org/2001/XMLSchema"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body>
    <cwmp:SetParameterValues>
      <ParameterList soapenc:arrayType="cwmp:ParameterValueStruct[2]">
        <ParameterValueStruct>
          <Name>Device.WiFi.SSID.1.SSID</Name>
          <Value xsi:type="xsd:string">{{ssid}}</Value>
        </ParameterValueStruct>
        <ParameterValueStruct>
          <Name>Device.WiFi.AccessPoint.1.Security.KeyPassphrase</Name>
          <Value xsi:type="xsd:string">{{password}}</Value>
        </ParameterValueStruct>
      </ParameterList>
    </cwmp:SetParameterValues>
  </soap:Body>
</soap:Envelope>`
  },
];

export const messageTemplateService = {
  getTemplatesByType(type: MessageType): MessageTemplate[] {
    const custom = JSON.parse(localStorage.getItem('custom_templates') || '[]');
    return [...DEFAULT_TEMPLATES.filter(t => t.type === type), ...custom.filter((t: any) => t.type === type)];
  },

  getAllDefaultTemplates(): MessageTemplate[] {
    return DEFAULT_TEMPLATES;
  }
};

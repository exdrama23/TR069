import { MessageTemplate, MessageType, MessageProtocol } from '../types/messageTemplates.types';

const DEFAULT_TEMPLATES: MessageTemplate[] = [
  // USP (TR-069 Modern)
  {
    id: 'def-usp-set',
    name: 'Padrão Set',
    type: 'Set',
    protocol: 'USP',
    isDefault: true,
    payload: JSON.stringify({
      header: { msg_id: "set-001", msg_type: 1 },
      body: { request: { update: { allow_partial: true, obj_config: [{ obj_path: "Device.WiFi.Radio.1.", param_map: [{ param: "Enable", value: "true" }] }] } } }
    }, null, 4)
  },
  {
    id: 'def-usp-delete',
    name: 'Padrão Delete',
    type: 'Delete',
    protocol: 'USP',
    isDefault: true,
    payload: JSON.stringify({
      header: { msg_id: "del-001", msg_type: 10 },
      body: { request: { delete: { allow_partial: true, obj_paths: ["Device.IP.Interface.3."] } } }
    }, null, 4)
  },
  {
    id: 'def-usp-add',
    name: 'Padrão Add',
    type: 'Add',
    protocol: 'USP',
    isDefault: true,
    payload: JSON.stringify({
      header: { msg_id: "add-001", msg_type: 8 },
      body: { request: { add: { allow_partial: true, obj_config: [{ obj_path: "Device.Hosts.Host.", param_map: [] }] } } }
    }, null, 4)
  },
  {
    id: 'def-usp-operate',
    name: 'Padrão Operate',
    type: 'Operate',
    protocol: 'USP',
    isDefault: true,
    payload: JSON.stringify({
      header: { msg_id: "oper-001", msg_type: 12 },
      body: { request: { operate: { command: "Device.IP.Interface.1.Reset()", command_key: "reset-001", send_resp: true } } }
    }, null, 4)
  },
  {
    id: 'def-usp-get',
    name: 'Padrão Get',
    type: 'Get',
    protocol: 'USP',
    isDefault: true,
    payload: JSON.stringify({
      header: { msg_id: "get-001", msg_type: 3 },
      body: { request: { get: { obj_paths: ["Device.DeviceInfo.Summary"] } } }
    }, null, 4)
  },
  {
    id: 'def-usp-get-supported',
    name: 'Padrão Get Supported DM',
    type: 'Get Supported DM',
    protocol: 'USP',
    isDefault: true,
    payload: JSON.stringify({
      header: { msg_id: "gsdm-001", msg_type: 5 },
      body: { request: { get_supported_dm: { obj_paths: ["Device."], return_commands: true, return_events: true } } }
    }, null, 4)
  },
  {
    id: 'def-usp-get-instances',
    name: 'Padrão Get Instances',
    type: 'Get Instances',
    protocol: 'USP',
    isDefault: true,
    payload: JSON.stringify({
      header: { msg_id: "gi-001", msg_type: 7 },
      body: { request: { get_instances: { obj_paths: ["Device.IP.Interface."], first_level_only: true } } }
    }, null, 4)
  },
  
  // CWMP (TR-069 Classic)
  {
    id: 'def-cwmp-set-param',
    name: 'Padrão SetParameterValues',
    type: 'SetParameterValues',
    protocol: 'CWMP',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body soap:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
    <cwmp:SetParameterValues>
      <ParameterList soapenc:arrayType="cwmp:ParameterValueStruct[1]">
        <ParameterValueStruct>
          <Name>Device.WiFi.Radio.1.Enable</Name>
          <Value xsi:type="xsd:boolean">1</Value>
        </ParameterValueStruct>
      </ParameterList>
      <ParameterKey>12345</ParameterKey>
    </cwmp:SetParameterValues>
  </soap:Body>
</soap:Envelope>`
  },
  {
    id: 'def-cwmp-delete-obj',
    name: 'Padrão DeleteObject',
    type: 'DeleteObject',
    protocol: 'CWMP',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body soap:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
    <cwmp:DeleteObject>
      <ObjectName>Device.IP.Interface.3.</ObjectName>
      <ParameterKey>12345</ParameterKey>
    </cwmp:DeleteObject>
  </soap:Body>
</soap:Envelope>`
  },
  {
    id: 'def-cwmp-add-obj',
    name: 'Padrão AddObject',
    type: 'AddObject',
    protocol: 'CWMP',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body soap:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
    <cwmp:AddObject>
      <ObjectName>Device.Hosts.Host.</ObjectName>
      <ParameterKey>12345</ParameterKey>
    </cwmp:AddObject>
  </soap:Body>
</soap:Envelope>`
  },
  {
    id: 'def-cwmp-reboot',
    name: 'Padrão Reboot',
    type: 'Reboot',
    protocol: 'CWMP',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body soap:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
    <cwmp:Reboot>
      <CommandKey>reboot-001</CommandKey>
    </cwmp:Reboot>
  </soap:Body>
</soap:Envelope>`
  },
  {
    id: 'def-cwmp-get-param',
    name: 'Padrão GetParameterValues',
    type: 'GetParameterValues',
    protocol: 'CWMP',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body soap:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
    <cwmp:GetParameterValues>
      <ParameterNames soapenc:arrayType="xsd:string[1]">
        <string>Device.DeviceInfo.Summary</string>
      </ParameterNames>
    </cwmp:GetParameterValues>
  </soap:Body>
</soap:Envelope>`
  },
  {
    id: 'def-cwmp-get-names',
    name: 'Padrão GetParameterNames',
    type: 'GetParameterNames',
    protocol: 'CWMP',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body soap:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
    <cwmp:GetParameterNames>
      <ParameterPath>Device.</ParameterPath>
      <NextLevel>false</NextLevel>
    </cwmp:GetParameterNames>
  </soap:Body>
</soap:Envelope>`
  },
  {
    id: 'def-cwmp-get-attr',
    name: 'Padrão GetParameterAttributes',
    type: 'GetParameterAttributes',
    protocol: 'CWMP',
    isDefault: true,
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:cwmp="urn:dslforum-org:cwmp-1-0">
  <soap:Header/>
  <soap:Body soap:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
    <cwmp:GetParameterAttributes>
      <ParameterNames soapenc:arrayType="xsd:string[1]">
        <string>Device.WiFi.Radio.1.</string>
      </ParameterNames>
    </cwmp:GetParameterAttributes>
  </soap:Body>
</soap:Envelope>`
  }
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

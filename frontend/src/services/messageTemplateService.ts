import { MessageTemplate, MessageType } from '../types/messageTemplates.types';

const DEFAULT_TEMPLATES: MessageTemplate[] = [
  // USP (TR-069 Modern)
  {
    id: 'def-usp-set',
    name: 'Rotate Connection Request Credentials',
    type: 'Set',
    protocol: 'USP',
    description: 'Loops through all the cwmp connected devices and re-provision the connection request credentials, rotating username and password every 12 hours.',
    isDefault: true,
    payload: `-- Rotate Connection Request Credentials Script
-- Rotates connection request credentials every 12 hours

local devices = get_all_devices()
local timestamp = os.time()
local interval = 12 * 3600 -- 12 hours in seconds

for i, device in ipairs(devices) do
  local lastRotation = device:get("cwmp.lastCredentialRotation") or 0
  local lastRotationTime = tonumber(lastRotation)
  
  if (timestamp - lastRotationTime) > interval then
    -- Generate new credentials
    local newUsername = "cwmp_" .. device.id:sub(1,8) .. "_" .. os.date("%Y%m%d%H")
    local newPassword = generate_random_password(16)
    
    -- Update device credentials
    device:set("InternetGatewayDevice.ManagementServer.ConnectionRequestUsername", newUsername)
    device:set("InternetGatewayDevice.ManagementServer.ConnectionRequestPassword", newPassword)
    device:set("cwmp.lastCredentialRotation", tostring(timestamp))
    
    log("INFO", "Rotated credentials for device: " .. device.id)
  end
end`
  },
  {
    id: 'def-usp-delete',
    name: 'Clean CPE Actions Queue',
    type: 'Delete',
    protocol: 'USP',
    description: 'Clean all devices async requests queue. Fire only once and forget.',
    isDefault: true,
    payload: `-- Clean CPE Actions Queue
-- Removes all pending async tasks from devices

local cleared = 0
local devices = get_all_devices()

for i, device in ipairs(devices) do
  local queue = device:get("cwmp.taskQueue") or {}
  
  if queue and #queue > 0 then
    device:set("cwmp.taskQueue", {})
    log("INFO", "Cleared " .. #queue .. " tasks for device: " .. device.id)
    cleared = cleared + #queue
  end
end

log("INFO", "Total tasks cleared: " .. cleared)`
  },
  {
    id: 'def-usp-add',
    name: 'Migrate TR-069 devices to USP',
    type: 'Add',
    protocol: 'USP',
    description: 'Every new device that connects to the ACS, migrate it to the USP protocol.',
    isDefault: true,
    payload: `-- Migrate TR-069 devices to USP
-- Automatically migrates new CWMP devices to USP protocol

local device_id = DEVICE_ID or os.getenv("DEVICE_ID")
local protocol = device:get("cwmp.protocolVersion") or "CWMP"

if protocol == "CWMP" or protocol == "1.2" then
  log("INFO", "Migrating device " .. device_id .. " from CWMP to USP")
  
  -- Update protocol configuration
  device:set("cwmp.protocol", "USP")
  device:set("cwmp.migrationTimestamp", tostring(os.time()))
  
  -- Configure USP connection parameters
  device:set("Device.USPServices.USPController.Enabled", true)
  device:set("Device.USPServices.USPController.EndpointID", device_id)
  
  -- Schedule device reboot to apply changes
  device:add_task("Reboot", {})
  log("INFO", "Device migration scheduled, reboot queued")
else
  log("INFO", "Device " .. device_id .. " already on USP protocol")
end`
  },
  {
    id: 'def-usp-operate',
    name: 'Set up Device Notifications / Subscriptions',
    type: 'Operate',
    protocol: 'USP',
    description: 'Every new device that connects to the USP Controller, provision it with the required subscriptions.',
    isDefault: true,
    payload: `-- Set up Device Notifications / Subscriptions
-- Configures USP subscriptions for new devices

local device_id = DEVICE_ID or os.getenv("DEVICE_ID")
local subscriptions = {
  "Device.ManagementServer.ParameterNotificationChange",
  "Device.NetworkProperties.DNSClient.Server",
  "Device.WiFi.Radio.Enable",
  "Device.Ethernet.Interface.Enable",
  "Device.PPP.Interface.Enable",
  "Device.UserInterface.Password"
}

log("INFO", "Setting up subscriptions for device: " .. device_id)

for idx, param in ipairs(subscriptions) do
  device:subscribe(param, "on_change")
  log("DEBUG", "Subscribed to: " .. param)
end

-- Enable device notifications
device:set("Device.ManagementServer.EnableNotifications", true)
device:set("Device.ManagementServer.NotificationLimit", 100)

log("INFO", "Device subscriptions configured successfully")`
  },
  {
    id: 'def-usp-get',
    name: 'Set PPPoE Credentials on Reset',
    type: 'Get',
    protocol: 'USP',
    description: 'Every time a CPE is factory reseted, set the PPPoE credentials of it to a default value.',
    isDefault: true,
    payload: `-- Set PPPoE Credentials on Reset
-- Detects factory reset and sets default PPPoE credentials

local device_id = DEVICE_ID or os.getenv("DEVICE_ID")
local lastBootTime = device:get("Device.DeviceInfo.UpTime") or 0
local lastBootRecord = device:get("cwmp.lastBootTime") or 0

-- Detect if device was recently rebooted (factory reset)
if tonumber(lastBootTime) < 300 and tonumber(lastBootRecord) > 0 then
  log("INFO", "Factory reset detected on device: " .. device_id)
  
  -- Set default PPPoE credentials
  local default_username = "isp_user_" .. device_id:sub(-6)
  local default_password = "ISPDefault@" .. os.date("%Y")
  
  device:set("Device.PPP.Interface.1.Name", "PPPoE-WAN")
  device:set("Device.PPP.Interface.1.Username", default_username)
  device:set("Device.PPP.Interface.1.Password", default_password)
  device:set("Device.PPP.Interface.1.Enable", true)
  
  log("INFO", "PPPoE credentials configured for device: " .. device_id)
end

-- Update last boot time record
device:set("cwmp.lastBootTime", tostring(os.time()))`
  },
  {
    id: 'def-usp-get-supported',
    name: 'Periodic Clean CPE Actions Queue',
    type: 'Get Supported DM',
    protocol: 'USP',
    description: 'Routine to clean all devices async requests queue every 24 hours',
    isDefault: true,
    payload: `-- Periodic Clean CPE Actions Queue
-- Runs every 24 hours to clean pending async tasks

local current_time = os.time()
local last_cleanup_time = tonumber(device:get("cwmp.lastQueueCleanup") or 0)
local cleanup_interval = 24 * 3600 -- 24 hours in seconds

if (current_time - last_cleanup_time) > cleanup_interval then
  log("INFO", "Starting periodic queue cleanup")
  
  local devices = get_all_devices()
  local total_cleared = 0
  
  for i, dev in ipairs(devices) do
    local queue = dev:get("cwmp.taskQueue") or {}
    
    if queue and #queue > 0 then
      -- Backup queue before clearing
      dev:set("cwmp.taskQueueBackup", queue)
      dev:set("cwmp.taskQueue", {})
      
      total_cleared = total_cleared + #queue
      log("DEBUG", "Cleared " .. #queue .. " tasks from device: " .. dev.id)
    end
  end
  
  device:set("cwmp.lastQueueCleanup", tostring(current_time))
  log("INFO", "Periodic cleanup completed. Total tasks cleared: " .. total_cleared)
else
  log("DEBUG", "Queue cleanup not due yet")
end`
  },
  {
    id: 'def-usp-get-instances',
    name: 'Get Device Configuration Summary',
    type: 'Get Instances',
    protocol: 'USP',
    description: 'Retrieve all active device instances and their current configuration status.',
    isDefault: true,
    payload: JSON.stringify({
      header: { msg_id: "gi-001", msg_type: 7 },
      body: { request: { get_instances: { obj_paths: ["Device.IP.Interface."], first_level_only: true } } }
    }, null, 4)
  },
  
  // CWMP (TR-069 Classic)
  {
    id: 'def-cwmp-set-param',
    name: 'Set Device Parameters',
    type: 'SetParameterValues',
    protocol: 'CWMP',
    description: 'Configure device parameters using CWMP SetParameterValues RPC method.',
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
    name: 'Delete Device Object',
    type: 'DeleteObject',
    protocol: 'CWMP',
    description: 'Remove device objects using CWMP DeleteObject RPC method.',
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
    name: 'Add Device Object',
    type: 'AddObject',
    protocol: 'CWMP',
    description: 'Create new device objects using CWMP AddObject RPC method.',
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
    name: 'Reboot Device',
    type: 'Reboot',
    protocol: 'CWMP',
    description: 'Remotely reboot devices using CWMP Reboot RPC method.',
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
    name: 'Get Parameter Values',
    type: 'GetParameterValues',
    protocol: 'CWMP',
    description: 'Retrieve parameter values from devices using CWMP GetParameterValues RPC method.',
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
    name: 'Get Parameter Names',
    type: 'GetParameterNames',
    protocol: 'CWMP',
    description: 'Retrieve parameter names from device data model using CWMP GetParameterNames RPC method.',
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
    name: 'Get Parameter Attributes',
    type: 'GetParameterAttributes',
    protocol: 'CWMP',
    description: 'Retrieve parameter attributes using CWMP GetParameterAttributes RPC method.',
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

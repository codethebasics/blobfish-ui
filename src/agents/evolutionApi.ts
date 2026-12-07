import { apiClient } from '../lib/apiClient'

export interface EvolutionPairing {
  instanceName: string
  qrCodeBase64: string
}

interface EvolutionPairingDto {
  instance_name: string
  qr_code_base64: string
}

export function startEvolutionPairing(agentId: string): Promise<EvolutionPairing> {
  return apiClient
    .post<EvolutionPairingDto>(`/v1/agents/${agentId}/channels/evolution`)
    .then((dto) => ({ instanceName: dto.instance_name, qrCodeBase64: dto.qr_code_base64 }))
}

export type EvolutionConnectionState = 'OPEN' | 'CLOSE' | 'CONNECTING'

export interface EvolutionChannelStatus {
  connectionState: EvolutionConnectionState
  channelEnabled: boolean
}

interface EvolutionChannelStatusDto {
  connection_state: string
  channel_enabled: boolean
}

export function getEvolutionStatus(agentId: string): Promise<EvolutionChannelStatus> {
  return apiClient
    .get<EvolutionChannelStatusDto>(`/v1/agents/${agentId}/channels/evolution`)
    .then((dto) => ({
      connectionState: dto.connection_state as EvolutionConnectionState,
      channelEnabled: dto.channel_enabled,
    }))
}

export function disconnectEvolutionChannel(agentId: string): Promise<void> {
  return apiClient.delete(`/v1/agents/${agentId}/channels/evolution`)
}

/** A Evolution as vezes devolve so o base64 puro, as vezes ja com o prefixo data: URI. */
export function toQrCodeDataUri(qrCodeBase64: string): string {
  return qrCodeBase64.startsWith('data:') ? qrCodeBase64 : `data:image/png;base64,${qrCodeBase64}`
}

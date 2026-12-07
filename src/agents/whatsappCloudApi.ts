import { apiClient } from '../lib/apiClient'

export interface ConnectWhatsAppCloudInput {
  code: string
  phoneNumberId: string
  wabaId: string
}

export function connectWhatsAppCloudChannel(
  agentId: string,
  input: ConnectWhatsAppCloudInput,
): Promise<void> {
  return apiClient.post(`/v1/agents/${agentId}/channels/whatsapp-cloud`, {
    code: input.code,
    phone_number_id: input.phoneNumberId,
    waba_id: input.wabaId,
  })
}

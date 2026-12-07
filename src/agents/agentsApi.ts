import { apiClient } from '../lib/apiClient'

export type AgentStatus = 'PENDING' | 'CONNECTED' | 'FAILED'

export interface Agent {
  id: string
  name: string
  baseUrl: string
  status: AgentStatus
  provisioned: boolean
  whatsAppChannelEnabled: boolean
  createdAt: string
}

interface AgentResponseDto {
  id: string
  name: string
  base_url: string
  status: string
  provisioned: boolean
  whatsapp_channel_enabled: boolean
  created_at: string
}

function fromDto(dto: AgentResponseDto): Agent {
  return {
    id: dto.id,
    name: dto.name,
    baseUrl: dto.base_url,
    status: dto.status as AgentStatus,
    provisioned: dto.provisioned,
    whatsAppChannelEnabled: dto.whatsapp_channel_enabled,
    createdAt: dto.created_at,
  }
}

export function listAgents(): Promise<Agent[]> {
  return apiClient.get<AgentResponseDto[]>('/v1/agents').then((dtos) => dtos.map(fromDto))
}

export function getAgent(id: string): Promise<Agent> {
  return apiClient.get<AgentResponseDto>(`/v1/agents/${id}`).then(fromDto)
}

export interface RegisterAgentInput {
  name: string
  baseUrl: string
  apiKeyBailey: string
}

export function registerAgent(input: RegisterAgentInput): Promise<Agent> {
  return apiClient
    .post<AgentResponseDto>('/v1/agents', {
      name: input.name,
      base_url: input.baseUrl,
      api_key_bailey: input.apiKeyBailey,
    })
    .then(fromDto)
}

export function deleteAgent(id: string): Promise<void> {
  return apiClient.delete(`/v1/agents/${id}`)
}

export interface ProvisionAgentInput {
  name: string
  anthropicApiKey: string
  openAiApiKey: string
}

export function provisionAgent(input: ProvisionAgentInput): Promise<Agent> {
  return apiClient
    .post<AgentResponseDto>('/v1/agents', {
      name: input.name,
      anthropic_api_key: input.anthropicApiKey,
      openai_api_key: input.openAiApiKey,
    })
    .then(fromDto)
}

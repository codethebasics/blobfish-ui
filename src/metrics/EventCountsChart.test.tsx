import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { EventCountsChart } from './EventCountsChart'
import { EVENT_TYPE_LABEL } from './eventTypes'

describe('EventCountsChart', () => {
  it('shows an empty-state message when there is no activity in the period', () => {
    render(<EventCountsChart counts={{}} />)

    expect(screen.getByText('Nenhuma atividade registrada nesse período.')).toBeInTheDocument()
  })

  it('lists every known event type with its count in the table view, zero-filling the missing ones', async () => {
    const user = userEvent.setup()
    render(<EventCountsChart counts={{ 'lead.qualified': 4, 'kb.miss': 1 }} />)

    await user.click(screen.getByText('Ver dados em tabela'))

    const leadRow = screen.getByText(EVENT_TYPE_LABEL['lead.qualified']).closest('tr')
    const repliesRow = screen.getByText(EVENT_TYPE_LABEL['reply.generated']).closest('tr')

    expect(leadRow).toHaveTextContent('4')
    expect(repliesRow).toHaveTextContent('0')
  })
})

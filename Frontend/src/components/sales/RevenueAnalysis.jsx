import { useState } from 'react'
import { IndianRupee } from 'lucide-react'
import ComparisonLineChart from './ComparisonLineChart'
import { Card, CardHeader } from './SalesUI'
import ViewToggle from './ViewToggle'
import { useAppTranslations } from '../../context/LanguageContext'

export default function RevenueAnalysis({ data }) {
  const [view, setView] = useState('daily')
  const t = useAppTranslations().sales

  return (
    <Card>
      <CardHeader
        icon={IndianRupee}
        title={t.revenueAnalysis}
        subtitle={t.revenueComparison}
        action={<ViewToggle value={view} onChange={setView} />}
      />
      <ComparisonLineChart
        data={data[view]}
        currentKey="selectedPeriodRevenue"
        previousKey="previousPeriodRevenue"
        currentLabel={t.selectedPeriod}
        previousLabel={t.previousPeriod}
      />
    </Card>
  )
}
import { useState } from 'react'
import { TrendingUp } from 'lucide-react'
import ComparisonLineChart from './ComparisonLineChart'
import { Card, CardHeader } from './SalesUI'
import ViewToggle from './ViewToggle'
import { useAppTranslations } from '../../context/LanguageContext'

export default function SalesTrend({ data }) {
  const [view, setView] = useState('daily')
  const t = useAppTranslations().sales

  return (
    <Card>
      <CardHeader
        icon={TrendingUp}
        title={t.salesTrend}
        subtitle={t.salesPerformance}
        action={<ViewToggle value={view} onChange={setView} />}
      />
      <ComparisonLineChart
        data={data[view]}
        currentKey="currentPeriodSales"
        previousKey="previousPeriodSales"
        currentLabel={t.currentPeriod}
        previousLabel={t.previousPeriod}
      />
    </Card>
  )
}
import { UpdatePrompt } from './components/UpdatePrompt'
import { DataProvider, useData } from './lib/data'

function Count() {
  const { dishes } = useData()
  return <p className="p-6">{dishes.length} dishes</p>
}

export function App() {
  return (
    <DataProvider>
      <Count />
      <UpdatePrompt />
    </DataProvider>
  )
}

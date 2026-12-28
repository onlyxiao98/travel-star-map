import { Compass, Plus } from 'lucide-react'

export function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Compass size={25} />
      </div>
      <h3>选择一颗星星</h3>
      <p>
        点击星图中的闪烁星点，
        <br />
        打开一段属于你们的旅程。
      </p>
      <button className="text-button" onClick={onAdd}>
        <Plus size={16} /> 添加第一段记忆
      </button>
    </div>
  )
}

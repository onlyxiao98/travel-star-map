import { Plus } from 'lucide-react'

function CompassRose() {
  return (
    <svg className="compass-rose" viewBox="-88 -74 176 148" fill="none" aria-hidden="true">
      <circle r="60" stroke="currentColor" opacity=".25" />
      <circle r="51" stroke="currentColor" strokeWidth="4" strokeDasharray=".9 5.51" opacity=".56" />
      <circle r="42" fill="#929cff" fillOpacity=".12" stroke="currentColor" opacity=".8" />
      {[0, 90, 180, 270].map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <path d="M0-70 2.5-60 0-51-2.5-60Z" fill="currentColor" />
          <path d="M0-39 3-14 0-6-3-14Z" fill="currentColor" opacity=".38" />
        </g>
      ))}
      <g className="compass-needle" transform="rotate(36)">
        <path d="M0-39 10 0 0 39-10 0Z" fill="#a4abff" stroke="#e4e8ff" />
        <path d="M0-39 10 0-10 0Z" fill="#fff" />
        <path d="M0-39 0 39-10 0Z" fill="#696ac0" opacity=".48" />
        <circle r="4.5" stroke="white" fill="#303568" />
      </g>
      <path d="M54-48Q55-39 63-38Q55-37 54-28Q53-37 45-38Q53-39 54-48M-61 11Q-60 24-50 25Q-60 26-61 39Q-62 26-72 25Q-62 24-61 11M-73-35Q-72-29-68-29Q-72-28-73-22Q-74-28-78-29Q-74-29-73-35" fill="white" />
    </svg>
  )
}

export function EmptyState({ onAdd, hasSites }: { onAdd: () => void; hasSites: boolean }) {
  return (
    <div className="empty-state">
      <CompassRose />
      <h3>{hasSites ? '选择一颗星星' : '点亮第一颗星'}</h3>
      <p>{hasSites ? <>点击星图中闪烁的星点，<br />打开一段属于你们的旅程。</> : <>记录一个去过的地方，<br />让旅行的回忆在星图上闪耀。</>}</p>
      <button className="add-memory" onClick={onAdd}>
        <Plus size={17} /> 添加旅行记忆
      </button>
    </div>
  )
}

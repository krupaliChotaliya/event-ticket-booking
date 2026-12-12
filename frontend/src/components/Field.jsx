/** A labelled text input, styled like the rest of the app. */
export default function Field({ label, ...props }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input required {...props} className="input" />
    </label>
  )
}

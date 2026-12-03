function AuthField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  autoComplete,
  minLength,
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-gray-200">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        minLength={minLength}
        required
        className="ui-field py-3.5 hover:border-white/20"
      />
    </div>
  )
}

export default AuthField

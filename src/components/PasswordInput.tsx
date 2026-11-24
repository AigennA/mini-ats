import { useState, type InputHTMLAttributes, type Ref } from 'react'
import { t } from '@/i18n/sv'
import { Button, controlClass, type ControlProps } from './ui'

// Lösenordsfält med Visa/Dölj, så att admin kan kontrollera vad som skrivs
// utan att det syns för andra som standard.
export default function PasswordInput({
  controlProps,
  ref,
  ...props
}: { controlProps: ControlProps; ref?: Ref<HTMLInputElement> } & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'id' | 'className'
>) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex gap-2">
      <input {...controlProps} {...props} ref={ref} type={visible ? 'text' : 'password'} className={controlClass} />
      <Button
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t.admin.hidePassword : t.admin.showPassword}
        aria-pressed={visible}
        className="shrink-0"
      >
        {visible ? t.admin.hide : t.admin.show}
      </Button>
    </div>
  )
}

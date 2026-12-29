import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseTabs from '@/components/ui/BaseTabs.vue'

describe('BaseTabs', () => {
  it('cambia de pestaña con las flechas del teclado', async () => {
    const wrapper = mount(BaseTabs, {
      props: {
        label: 'Prueba',
        tabs: [
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B' },
        ],
        modelValue: 'a',
        'onUpdate:modelValue': (v: string) => wrapper.setProps({ modelValue: v }),
      },
      attachTo: document.body,
    })
    await wrapper.get('[role="tablist"]').trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.props('modelValue')).toBe('b')
    expect(wrapper.get('[data-tab="b"]').attributes('aria-selected')).toBe('true')
    await wrapper.get('[role="tablist"]').trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.props('modelValue')).toBe('a')
    wrapper.unmount()
  })
})

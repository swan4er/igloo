'use client'

import { Component, type ReactNode } from 'react'
import { NoWebGL } from './NoWebGL'

type Props = { children: ReactNode }
type State = { failed: boolean }

/**
 * Ошибка внутри трёхмерной сцены не должна ронять всю страницу:
 * лендинг ниже обязан остаться рабочим.
 */
export class SceneBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Сцена упала:', error)
  }

  render() {
    if (this.state.failed) return <NoWebGL />
    return this.props.children
  }
}

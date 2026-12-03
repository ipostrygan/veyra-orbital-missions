"use client"

import { Component, type ReactNode } from "react"

type ErrorBoundaryProps = {
  readonly fallback: ReactNode
  readonly children: ReactNode
}

/**
 * Renders `fallback` if anything below throws. For progressive enhancements
 * (WebGL, large assets) whose failure should never take the page down.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) this.props.onReset();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[320px] flex flex-col items-center justify-center p-6 text-center surface-card m-4">
          <div className="rounded-full bg-red-100 dark:bg-red-950/60 p-3 text-red-600 dark:text-red-400 mb-3">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Unexpected Interface Error
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md">
            {this.state.errorMessage}
          </p>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<RotateCcw className="h-4 w-4" />}
            onClick={this.handleReset}
            className="mt-4"
          >
            Recover View
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

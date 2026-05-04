import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

interface Props {
    children?: ReactNode;
}

interface State {
    hasError: boolean;
    error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false
    };

    public static getDerivedStateFromError(error: Error): State {
        // Update state so the next render will show the fallback UI.
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error:', error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen w-full flex items-center justify-center p-4 bg-muted/30">
                    <Card className="max-w-md shadow-lg border-t-4 border-t-destructive">
                        <CardHeader className="text-center space-y-2">
                            <div className="mx-auto w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
                                <AlertCircle className="w-6 h-6 text-destructive" />
                            </div>
                            <CardTitle className="text-2xl font-bold">Something went wrong</CardTitle>
                            <CardDescription>
                                We encountered an unexpected error while rendering this page.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="bg-muted p-4 rounded-md overflow-x-auto text-xs font-mono text-muted-foreground">
                                {this.state.error?.message || 'Unknown error occurred'}
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-center">
                            <Button
                                onClick={() => window.location.reload()}
                                className="gap-2"
                            >
                                <RotateCcw className="w-4 h-4" /> Try Again
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            );
        }

        return this.props.children;
    }
}

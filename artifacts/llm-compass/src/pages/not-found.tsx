import { Link } from "wouter";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-border">
        <CardContent className="pt-6 text-center space-y-6">
          <div className="flex justify-center">
            <div className="p-4 bg-destructive/10 rounded-full text-destructive">
              <AlertCircle className="h-10 w-10" />
            </div>
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-foreground">404 - Process Terminated</h1>
            <p className="text-muted-foreground text-sm font-mono">
              The requested routing path could not be resolved in the current environment.
            </p>
          </div>
          <div className="pt-4 border-t border-border">
            <Link href="/" className="inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm h-10 px-4 py-2 text-sm">
              Return to Compass
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

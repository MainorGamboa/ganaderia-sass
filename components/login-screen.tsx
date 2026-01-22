"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tractor, Mail, Lock, Loader2, CheckCircle } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"

type AuthTab = "password" | "magic-link"

export function LoginScreen() {
  const { signInWithEmail, signInWithLink, loading } = useAuth()
  
  const [activeTab, setActiveTab] = useState<AuthTab>("password")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [magicLinkSent, setMagicLinkSent] = useState(false)

  const handlePasswordLogin = async () => {
    setError("")
    
    if (!email.trim()) {
      setError("Ingresa tu correo electronico")
      return
    }
    if (!password) {
      setError("Ingresa tu contrasena")
      return
    }

    const result = await signInWithEmail(email, password)
    
    if (!result.success) {
      setError(result.error || "Error al iniciar sesion")
    }
  }

  const handleMagicLink = async () => {
    setError("")
    
    if (!email.trim()) {
      setError("Ingresa tu correo electronico")
      return
    }

    const result = await signInWithLink(email)
    
    if (result.success) {
      setMagicLinkSent(true)
    } else {
      setError(result.error || "Error al enviar el enlace")
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      if (activeTab === "password") {
        handlePasswordLogin()
      } else {
        handleMagicLink()
      }
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
            <Tractor className="w-8 h-8 text-primary" />
          </div>
          <div>
            <CardTitle className="text-2xl">AgroGestion</CardTitle>
            <CardDescription className="mt-2">Tu finca en tu bolsillo</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as AuthTab); setError(""); setMagicLinkSent(false) }}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="password" className="gap-2">
                <Lock className="w-4 h-4" />
                Contrasena
              </TabsTrigger>
              <TabsTrigger value="magic-link" className="gap-2">
                <Mail className="w-4 h-4" />
                Magic Link
              </TabsTrigger>
            </TabsList>

            {/* Password Login Tab */}
            <TabsContent value="password" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="email-password">Correo electronico</Label>
                <Input
                  id="email-password"
                  type="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="h-12 text-base"
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Contrasena</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Tu contrasena"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="h-12 text-base"
                  disabled={loading}
                />
              </div>

              <Button 
                onClick={handlePasswordLogin} 
                className="w-full h-12 text-base font-medium"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Entrando...
                  </>
                ) : (
                  "Entrar"
                )}
              </Button>
            </TabsContent>

            {/* Magic Link Tab */}
            <TabsContent value="magic-link" className="space-y-4 mt-4">
              {magicLinkSent ? (
                <div className="text-center py-6 space-y-4">
                  <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Enlace enviado</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Revisa tu correo <strong>{email}</strong> y haz clic en el enlace para entrar.
                    </p>
                  </div>
                  <Button 
                    variant="outline" 
                    onClick={() => setMagicLinkSent(false)}
                    className="mt-4"
                  >
                    Enviar otro enlace
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="email-magic">Correo electronico</Label>
                    <Input
                      id="email-magic"
                      type="email"
                      placeholder="tu@correo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={handleKeyDown}
                      className="h-12 text-base"
                      disabled={loading}
                    />
                  </div>

                  <p className="text-sm text-muted-foreground">
                    Te enviaremos un enlace magico a tu correo. Solo haz clic para entrar, sin necesidad de contrasena.
                  </p>

                  <Button 
                    onClick={handleMagicLink} 
                    className="w-full h-12 text-base font-medium"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      "Enviar enlace magico"
                    )}
                  </Button>
                </>
              )}
            </TabsContent>
          </Tabs>

          {error && <p className="text-sm text-destructive text-center">{error}</p>}

          <p className="text-xs text-muted-foreground text-center mt-4">
            La sesion se mantendra activa en este dispositivo
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

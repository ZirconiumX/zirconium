export interface ConfigShape {
   owner: string
   ownerName: string
   header: string
   footer: string
   prefixes: string[]
   error: string
}

/**
 * Global static configuration shared by the library and plugins.
 */
export class Config {
   static owner = ''
   static ownerName = ''
   static header = 'Zirconium'
   static footer = '© Zirconium'
   static prefixes = ['.', '#', '!', '/']
   static error = 'An error occurred while processing the command.'

   /**
    * Override one or more configuration values.
    */
   static setup(options: Partial<ConfigShape>): void {
      Object.assign(Config, options)
   }
}

export type ZirconiumErrorCode =
   | 'NO_ENGINE'
   | 'NO_SESSION'
   | 'NO_FFMPEG'
   | 'UNSUPPORTED_MEDIA'
   | 'NOT_SUPPORTED'
   | 'PLUGIN_ERROR'
   | 'LOGGED_OUT'
   | 'CONNECTION_REPLACED'
   | 'CONNECTION_REJECTED'
   | 'PAIRING_FAILED'
   | 'NOT_CONNECTED'
   | 'INVALID_BUTTONS'

/**
 * Error thrown by Zirconium with a machine readable code.
 */
export class ZirconiumError extends Error {
   readonly code: ZirconiumErrorCode

   constructor(message: string, code: ZirconiumErrorCode, options?: ErrorOptions) {
      super(message, options)
      this.name = 'ZirconiumError'
      this.code = code
   }
}

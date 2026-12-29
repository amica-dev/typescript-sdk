/* tslint:disable */
/* eslint-disable */
/**
 * Amica Cloud API
 * L\'Amica Cloud API fornisce accesso programmatico a tutti i dati aziendali gestiti da [Amica 20](https://gestionaleamica.com). Supporta il ciclo completo di documenti, fatture, magazzino, contabilità e anagrafiche. Per guide e documentazione completa, visitare [amica.dev](https://amica.dev/).  ## Autenticazione  Tutte le richieste API richiedono un token OAuth 2.0 Bearer valido, da includere nell\'header `Authorization`:  ``` Authorization: Bearer <token> ```  ### Registra la tua app  Per integrare l\'Amica Cloud API registra la tua applicazione sull\'[**App Store di Amica**](https://apps.amica20.it). Al termine della registrazione ottieni una coppia di credenziali OAuth 2.0 — `client_id` e `client_secret` (il secret è mostrato **una sola volta**) — e scegli gli **scope** e il **flusso di autenticazione** desiderati.  ### Scegli il flusso  La scelta dipende da **come** la tua applicazione si autentica:  - C\'è un **utente** che può accedere via browser (web app, SPA, app mobile)? → **Authorization Code con PKCE**. - È un **servizio headless** (backend, batch, integrazione server-to-server) di una **singola azienda**, senza un utente che effettua il login? → **Client Credentials**.  #### Authorization Code con PKCE  Consigliato per le app che operano per conto di un utente Amica ed è l\'**unico flusso disponibile per le app pubblicate sul marketplace**. Una sola registrazione serve un numero qualsiasi di aziende: ogni utente autorizza la tua app per la propria azienda tramite la pagina di consenso dell\'identity provider, e il token riceve automaticamente il contesto di quell\'azienda. La tua app riceve un `code` da scambiare con un access token.  ``` GET  {identity-provider}/connect/authorize?response_type=code&client_id=<client_id>&redirect_uri=<redirect_uri>&scope=openid%20read%20write%20documenti&code_challenge=<challenge>&code_challenge_method=S256 POST {identity-provider}/connect/token      grant_type=authorization_code&code=<code>&code_verifier=<verifier>&client_id=<client_id>&client_secret=<client_secret>&redirect_uri=<redirect_uri> ```  #### Client Credentials  Per integrazioni **server-to-server** senza utente interattivo. Disponibile solo per le **app private**, non per quelle pubblicate sul marketplace. Un\'app Client Credentials è **legata a una singola azienda** — quella dell\'utente che la registra — e il token ne riceve automaticamente il contesto. Per servire un\'azienda diversa serve una registrazione separata; se devi distribuire la stessa app a più aziende usa invece **Authorization Code**.  ``` POST {identity-provider}/connect/token Content-Type: application/x-www-form-urlencoded  grant_type=client_credentials&client_id=<client_id>&client_secret=<client_secret>&scope=comune read write documenti ```  > **Importante:** non includere lo scope `openid` (né `profile`/`email`) in questo flusso. `openid` attiva OpenID Connect — richiede un utente che effettua il login e l\'emissione di un ID token — cosa che un flusso server-to-server non prevede: la richiesta viene rifiutata con l\'errore `Client cannot request OpenID scopes in client credentials flow`. Indica solo gli scope di risorsa (`comune`, `magazzino`, `documenti`, `contabilita`, ed eventualmente `read`/`write`).  In entrambi i casi la risposta contiene l\'`access_token` (JWT con `aud: amica-cloud`) da usare nelle chiamate successive finché non scade (`expires_in`), dopodiché va richiesto un nuovo token. Ogni token contiene uno o più **scope** che determinano le aree accessibili (vedi sotto). Dalla [API Reference](https://amica.dev) è possibile incollare un access token per provare gli endpoint direttamente dal browser.  ## Scope di autorizzazione  L\'accesso agli endpoint è governato dagli scope presenti nel token OAuth:  | Scope | Descrizione | |-|-| | `comune` | Anagrafiche: contatti, indirizzi, nazioni, valute, modalità di pagamento, ecc. | | `magazzino` | Magazzino: articoli, listini, movimenti di magazzino, giacenze, distinte base. | | `contabilita` | Contabilità: registrazioni contabili, scadenze, castelletti IVA, fatture elettroniche XML. | | `documenti` | Documenti: fatture, note di credito, DDT, ordini, preventivi, proforma ed emissione. |  Una richiesta verso un endpoint non coperto dallo scope del token riceverà una risposta `403 Forbidden`.  ## Company ID  La maggior parte degli endpoint è relativa a una specifica azienda e segue il pattern:  ``` /api/v3/{companyId}/risorsa ```  Il `companyId` è l\'identificativo univoco di ciascun database aziendale. Usare l\'endpoint `GET /api/v3/config/Azienda` per ottenere l\'elenco delle aziende disponibili.  ## Paginazione  Gli endpoint che restituiscono liste supportano la paginazione tramite query parameter:  | Parametro | Descrizione | |-|-| | `Skip` | Numero di elementi da saltare dall\'inizio del set di risultati. | | `Take` | Numero di elementi da includere nella risposta. |  La risposta include due header:  | Header | Descrizione | |-|-| | `X-Read-TotalCount` | Numero totale di elementi che soddisfano il filtro corrente. | | `X-Read-Count` | Numero di elementi effettivamente restituiti nel body della risposta. |  ## Ordinamento e filtri  Gli endpoint lista accettano parametri aggiuntivi:  | Parametro | Descrizione | |-|-| | `Order` | Lista di proprietà per l\'ordinamento, separate da virgola. Un segno meno (`-`) prima del nome indica ordine discendente. Es. `-RagioneSociale1,Citta`. | | `Filter` | Condizioni di ricerca: lista di espressioni separate da virgola, ciascuna formata da nome campo, operatore, valore ed eventuale connettore logico. Operatori: `$eq`, `$ne`, `$gt`, `$lt`, `$lte`, `$gte`, `$ct` (contiene), `$nct`, `$sw` (inizia con), `$ew` (finisce con). Connettori: `$and` (default, omissibile) e `$or`; le sotto-query si racchiudono tra `[]`. Es. `RagioneSociale1 $ct acme $or, Fido $gt 1000`. | | `SkipTotalCount` | Se `true`, l\'header `X-Read-TotalCount` viene omesso dalla risposta: migliori prestazioni a scapito del conteggio totale. Default `false`. |  ## Espansione oggetti correlati  Gli endpoint singoli e lista supportano il parametro `Expand`. Quando fornito, gli oggetti correlati vengono inclusi inline nella risposta anziché restituiti come riferimenti. È possibile specificare espansioni multiple separate da virgola.  ## Gestione errori  L\'API usa codici di stato HTTP standard e restituisce [RFC 7807](https://tools.ietf.org/html/rfc7807) Problem Details in caso di errore:  | Codice | Significato | |-|-| | `400` | Bad Request — validazione fallita o parametro obbligatorio mancante. | | `401` | Unauthorized — token mancante o scaduto. | | `403` | Forbidden — accesso negato (vedi sotto le possibili cause). | | `404` | Not Found — la risorsa richiesta non esiste. | | `409` | Conflict — conflitto di concorrenza. | | `422` | Unprocessable Entity — entità non processabile (es. token di concorrenza obsoleto). |  Un `403` può avere tre cause; nelle ultime due il campo `code` della risposta indica quale:  - il token non possiede lo scope richiesto dall\'endpoint; - `code: cloud_not_active` — l\'account lavora con una connessione locale e la Cloud API non espone i suoi dati. Per attivare il servizio cloud contatta l\'assistenza, poi richiedi un nuovo token: lo stato del servizio è letto al rilascio del token; - `code: company_license_not_active` — la licenza dell\'azienda indicata nel percorso è scaduta o non è attiva. Le altre aziende con licenza attiva restano accessibili.  Il motivo dell\'errore è sempre nel campo `detail`. Ogni risposta di errore riporta inoltre `overridable`: quando vale `true`, l\'errore di validazione è *forzabile* e basta ripetere la stessa richiesta aggiungendo `validationOverride=true` alla query string perché il servizio la accetti. È il caso delle anomalie formali su dati reali — la partita IVA di un fornitore estero, per esempio — che il cliente ha comunque bisogno di registrare.  ## Controllo della concorrenza  Le entità contengono una proprietà `ConcurrencyToken`. Quando si aggiorna un\'entità tramite `PUT`, il token nel body della richiesta viene confrontato con il valore memorizzato. Se differiscono, viene restituito un `422 Unprocessable Entity`. Usare sempre l\'ultimo token ricevuto da una risposta `GET` o `POST`. 
 *
 * The version of the OpenAPI document: 3.3.10
 * Contact: assistenza@gestionaleamica.com
 *
 * NOTE: This class is auto generated by OpenAPI Generator (https://openapi-generator.tech).
 * https://openapi-generator.tech
 * Do not edit the class manually.
 */

import { mapValues } from '../runtime';
import type { Anagrafica } from './Anagrafica';
import {
    AnagraficaFromJSON,
    AnagraficaFromJSONTyped,
    AnagraficaToJSON,
    AnagraficaToJSONTyped,
} from './Anagrafica';
import type { CategoriaAnagrafica } from './CategoriaAnagrafica';
import {
    CategoriaAnagraficaFromJSON,
    CategoriaAnagraficaFromJSONTyped,
    CategoriaAnagraficaToJSON,
    CategoriaAnagraficaToJSONTyped,
} from './CategoriaAnagrafica';
import type { CausaleIva } from './CausaleIva';
import {
    CausaleIvaFromJSON,
    CausaleIvaFromJSONTyped,
    CausaleIvaToJSON,
    CausaleIvaToJSONTyped,
} from './CausaleIva';
import type { Pagamento } from './Pagamento';
import {
    PagamentoFromJSON,
    PagamentoFromJSONTyped,
    PagamentoToJSON,
    PagamentoToJSONTyped,
} from './Pagamento';
import type { Listino } from './Listino';
import {
    ListinoFromJSON,
    ListinoFromJSONTyped,
    ListinoToJSON,
    ListinoToJSONTyped,
} from './Listino';

/**
 * Impostazioni e informazioni di acquisto di un'`Anagrafica`.
 * @export
 * @interface SchedaFornitore
 */
export interface SchedaFornitore {
    /**
     * Identificativo univoco.
     * @type {number}
     * @memberof SchedaFornitore
     */
    id?: number;
    /**
     * Il token di concorrenza implementa il controllo di concorrenza ottimistica: a ogni operazione di aggiornamento o cancellazione il valore del token sul database viene confrontato con quello sull'entità. Se i valori coincidono, l'operazione viene eseguita; se differiscono, si assume che un altro utente abbia effettuato una scrittura nel frattempo e l'aggiornamento viene rifiutato.
     * @type {number}
     * @memberof SchedaFornitore
     */
    concurrencyToken?: number;
    /**
     * Identificativo univoco di `Anagrafica`.
     * @type {number}
     * @memberof SchedaFornitore
     */
    anagraficaId?: number | null;
    /**
     * Identificativo univoco di `Pagamento`.
     * @type {number}
     * @memberof SchedaFornitore
     */
    pagamentoId?: number | null;
    /**
     * 
     * @type {Pagamento}
     * @memberof SchedaFornitore
     */
    pagamento?: Pagamento;
    /**
     * Identificativo univoco di `Listino`.
     * @type {number}
     * @memberof SchedaFornitore
     */
    listinoId?: number | null;
    /**
     * 
     * @type {Listino}
     * @memberof SchedaFornitore
     */
    listino?: Listino;
    /**
     * Identificativo univoco di `CapoArea`.
     * @type {number}
     * @memberof SchedaFornitore
     */
    capoAreaId?: number | null;
    /**
     * 
     * @type {Anagrafica}
     * @memberof SchedaFornitore
     */
    capoArea?: Anagrafica;
    /**
     * Identificativo univoco di `CategoriaAnagrafica`.
     * @type {number}
     * @memberof SchedaFornitore
     */
    categoriaAnagraficaId?: number | null;
    /**
     * 
     * @type {CategoriaAnagrafica}
     * @memberof SchedaFornitore
     */
    categoriaAnagrafica?: CategoriaAnagrafica;
    /**
     * Identificativo univoco di `CausaleIva`.
     * @type {number}
     * @memberof SchedaFornitore
     */
    causaleIvaId?: number | null;
    /**
     * 
     * @type {CausaleIva}
     * @memberof SchedaFornitore
     */
    causaleIva?: CausaleIva;
    /**
     * Fatturato realizzato nell'anno corrente.
     * @type {number}
     * @memberof SchedaFornitore
     */
    fatturatoAnnoCorrente?: number;
    /**
     * Numero di fatture ricevute nell'anno corrente.
     * @type {number}
     * @memberof SchedaFornitore
     */
    numeroFattureAnnoCorrente?: number;
    /**
     * Importo insoluto nell'anno corrente.
     * @type {number}
     * @memberof SchedaFornitore
     */
    insolutiAnnoCorrente?: number;
    /**
     * Numero di insoluti nell'anno corrente.
     * @type {number}
     * @memberof SchedaFornitore
     */
    numeroInsolutiAnnoCorrente?: number;
    /**
     * Fatturato realizzato nell'anno precedente.
     * @type {number}
     * @memberof SchedaFornitore
     */
    fatturatoAnnoPrecedente?: number;
    /**
     * Numero di fatture emesse nell'anno precedente.
     * @type {number}
     * @memberof SchedaFornitore
     */
    numeroFattureAnnoPrecedente?: number;
    /**
     * Importo insoluto nell'anno precedente.
     * @type {number}
     * @memberof SchedaFornitore
     */
    insolutiAnnoPrecedente?: number;
    /**
     * Numero di insoluti verificatisi nell'anno precedente.
     * @type {number}
     * @memberof SchedaFornitore
     */
    numeroInsolutiAnnoPrecedente?: number;
    /**
     * Data dell'ultima fattura.
     * @type {Date}
     * @memberof SchedaFornitore
     */
    dataUltimaFattura?: Date | null;
    /**
     * Data dell'ultimo pagamento.
     * @type {Date}
     * @memberof SchedaFornitore
     */
    dataUltimoPagamento?: Date | null;
    /**
     * Data dell'ultimo insoluto.
     * @type {Date}
     * @memberof SchedaFornitore
     */
    dataUltimoInsoluto?: Date | null;
    /**
     * Numero di conto, in formato grezzo (es. "  100   20"). Sono ammessi fino a cinque livelli.
     * @type {string}
     * @memberof SchedaFornitore
     */
    contoRaw?: string | null;
    /**
     * Numero di conto, in formato leggibile (es. "100.20").
     * @type {string}
     * @memberof SchedaFornitore
     */
    readonly conto?: string | null;
    /**
     * Numero di iscrizione a ruolo.
     * @type {string}
     * @memberof SchedaFornitore
     */
    iscrizioneRuolo?: string | null;
    /**
     * Numero di registrazione Enasarco.
     * @type {string}
     * @memberof SchedaFornitore
     */
    enasarco?: string | null;
}

/**
 * Check if a given object implements the SchedaFornitore interface.
 */
export function instanceOfSchedaFornitore(value: object): value is SchedaFornitore {
    return true;
}

export function SchedaFornitoreFromJSON(json: any): SchedaFornitore {
    return SchedaFornitoreFromJSONTyped(json, false);
}

export function SchedaFornitoreFromJSONTyped(json: any, ignoreDiscriminator: boolean): SchedaFornitore {
    if (json == null) {
        return json;
    }
    return {
        
        'id': json['id'] == null ? undefined : json['id'],
        'concurrencyToken': json['concurrencyToken'] == null ? undefined : json['concurrencyToken'],
        'anagraficaId': json['anagraficaId'] == null ? undefined : json['anagraficaId'],
        'pagamentoId': json['pagamentoId'] == null ? undefined : json['pagamentoId'],
        'pagamento': json['pagamento'] == null ? undefined : PagamentoFromJSON(json['pagamento']),
        'listinoId': json['listinoId'] == null ? undefined : json['listinoId'],
        'listino': json['listino'] == null ? undefined : ListinoFromJSON(json['listino']),
        'capoAreaId': json['capoAreaId'] == null ? undefined : json['capoAreaId'],
        'capoArea': json['capoArea'] == null ? undefined : AnagraficaFromJSON(json['capoArea']),
        'categoriaAnagraficaId': json['categoriaAnagraficaId'] == null ? undefined : json['categoriaAnagraficaId'],
        'categoriaAnagrafica': json['categoriaAnagrafica'] == null ? undefined : CategoriaAnagraficaFromJSON(json['categoriaAnagrafica']),
        'causaleIvaId': json['causaleIvaId'] == null ? undefined : json['causaleIvaId'],
        'causaleIva': json['causaleIva'] == null ? undefined : CausaleIvaFromJSON(json['causaleIva']),
        'fatturatoAnnoCorrente': json['fatturatoAnnoCorrente'] == null ? undefined : json['fatturatoAnnoCorrente'],
        'numeroFattureAnnoCorrente': json['numeroFattureAnnoCorrente'] == null ? undefined : json['numeroFattureAnnoCorrente'],
        'insolutiAnnoCorrente': json['insolutiAnnoCorrente'] == null ? undefined : json['insolutiAnnoCorrente'],
        'numeroInsolutiAnnoCorrente': json['numeroInsolutiAnnoCorrente'] == null ? undefined : json['numeroInsolutiAnnoCorrente'],
        'fatturatoAnnoPrecedente': json['fatturatoAnnoPrecedente'] == null ? undefined : json['fatturatoAnnoPrecedente'],
        'numeroFattureAnnoPrecedente': json['numeroFattureAnnoPrecedente'] == null ? undefined : json['numeroFattureAnnoPrecedente'],
        'insolutiAnnoPrecedente': json['insolutiAnnoPrecedente'] == null ? undefined : json['insolutiAnnoPrecedente'],
        'numeroInsolutiAnnoPrecedente': json['numeroInsolutiAnnoPrecedente'] == null ? undefined : json['numeroInsolutiAnnoPrecedente'],
        'dataUltimaFattura': json['dataUltimaFattura'] == null ? undefined : (new Date(json['dataUltimaFattura'])),
        'dataUltimoPagamento': json['dataUltimoPagamento'] == null ? undefined : (new Date(json['dataUltimoPagamento'])),
        'dataUltimoInsoluto': json['dataUltimoInsoluto'] == null ? undefined : (new Date(json['dataUltimoInsoluto'])),
        'contoRaw': json['contoRaw'] == null ? undefined : json['contoRaw'],
        'conto': json['conto'] == null ? undefined : json['conto'],
        'iscrizioneRuolo': json['iscrizioneRuolo'] == null ? undefined : json['iscrizioneRuolo'],
        'enasarco': json['enasarco'] == null ? undefined : json['enasarco'],
    };
}

export function SchedaFornitoreToJSON(json: any): SchedaFornitore {
    return SchedaFornitoreToJSONTyped(json, false);
}

export function SchedaFornitoreToJSONTyped(value?: Omit<SchedaFornitore, 'conto'> | null, ignoreDiscriminator: boolean = false): any {
    if (value == null) {
        return value;
    }

    return {
        
        'id': value['id'],
        'concurrencyToken': value['concurrencyToken'],
        'anagraficaId': value['anagraficaId'],
        'pagamentoId': value['pagamentoId'],
        'pagamento': PagamentoToJSON(value['pagamento']),
        'listinoId': value['listinoId'],
        'listino': ListinoToJSON(value['listino']),
        'capoAreaId': value['capoAreaId'],
        'capoArea': AnagraficaToJSON(value['capoArea']),
        'categoriaAnagraficaId': value['categoriaAnagraficaId'],
        'categoriaAnagrafica': CategoriaAnagraficaToJSON(value['categoriaAnagrafica']),
        'causaleIvaId': value['causaleIvaId'],
        'causaleIva': CausaleIvaToJSON(value['causaleIva']),
        'fatturatoAnnoCorrente': value['fatturatoAnnoCorrente'],
        'numeroFattureAnnoCorrente': value['numeroFattureAnnoCorrente'],
        'insolutiAnnoCorrente': value['insolutiAnnoCorrente'],
        'numeroInsolutiAnnoCorrente': value['numeroInsolutiAnnoCorrente'],
        'fatturatoAnnoPrecedente': value['fatturatoAnnoPrecedente'],
        'numeroFattureAnnoPrecedente': value['numeroFattureAnnoPrecedente'],
        'insolutiAnnoPrecedente': value['insolutiAnnoPrecedente'],
        'numeroInsolutiAnnoPrecedente': value['numeroInsolutiAnnoPrecedente'],
        'dataUltimaFattura': value['dataUltimaFattura'] == null ? undefined : ((value['dataUltimaFattura'] as any).toISOString()),
        'dataUltimoPagamento': value['dataUltimoPagamento'] == null ? undefined : ((value['dataUltimoPagamento'] as any).toISOString()),
        'dataUltimoInsoluto': value['dataUltimoInsoluto'] == null ? undefined : ((value['dataUltimoInsoluto'] as any).toISOString()),
        'contoRaw': value['contoRaw'],
        'iscrizioneRuolo': value['iscrizioneRuolo'],
        'enasarco': value['enasarco'],
    };
}


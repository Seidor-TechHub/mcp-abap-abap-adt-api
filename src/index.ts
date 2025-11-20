#!/usr/bin/env node

import { config } from 'dotenv';
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  McpError,
  ErrorCode
} from "@modelcontextprotocol/sdk/types.js";
import { ADTClient, session_types } from "abap-adt-api";
import path from 'path';
import { AuthHandlers } from './handlers/AuthHandlers.js';
import { TransportHandlers } from './handlers/TransportHandlers.js';
import { ObjectHandlers } from './handlers/ObjectHandlers.js';
import { ClassHandlers } from './handlers/ClassHandlers.js';
import { CodeAnalysisHandlers } from './handlers/CodeAnalysisHandlers.js';
import { ObjectLockHandlers } from './handlers/ObjectLockHandlers.js';
import { ObjectSourceHandlers } from './handlers/ObjectSourceHandlers.js';
import { ObjectDeletionHandlers } from './handlers/ObjectDeletionHandlers.js';
import { ObjectManagementHandlers } from './handlers/ObjectManagementHandlers.js';
import { ObjectRegistrationHandlers } from './handlers/ObjectRegistrationHandlers.js';
import { NodeHandlers } from './handlers/NodeHandlers.js';
import { DiscoveryHandlers } from './handlers/DiscoveryHandlers.js';
import { UnitTestHandlers } from './handlers/UnitTestHandlers.js';
import { PrettyPrinterHandlers } from './handlers/PrettyPrinterHandlers.js';
import { GitHandlers } from './handlers/GitHandlers.js';
import { DdicHandlers } from './handlers/DdicHandlers.js';
import { ServiceBindingHandlers } from './handlers/ServiceBindingHandlers.js';
import { QueryHandlers } from './handlers/QueryHandlers.js';
import { FeedHandlers } from './handlers/FeedHandlers.js';
import { DebugHandlers } from './handlers/DebugHandlers.js';
import { RenameHandlers } from './handlers/RenameHandlers.js';
import { AtcHandlers } from './handlers/AtcHandlers.js';
import { TraceHandlers } from './handlers/TraceHandlers.js';
import { RefactorHandlers } from './handlers/RefactorHandlers.js';
import { RevisionHandlers } from './handlers/RevisionHandlers.js';

config({ path: path.resolve(__dirname, '../.env') });

export class AbapAdtServer extends Server {
  private adtClient: ADTClient;
  private authHandlers: AuthHandlers;
  private transportHandlers: TransportHandlers;
  private objectHandlers: ObjectHandlers;
  private classHandlers: ClassHandlers;
  private codeAnalysisHandlers: CodeAnalysisHandlers;
  private objectLockHandlers: ObjectLockHandlers;
  private objectSourceHandlers: ObjectSourceHandlers;
  private objectDeletionHandlers: ObjectDeletionHandlers;
  private objectManagementHandlers: ObjectManagementHandlers;
  private objectRegistrationHandlers: ObjectRegistrationHandlers;
  private nodeHandlers: NodeHandlers;
  private discoveryHandlers: DiscoveryHandlers;
  private unitTestHandlers: UnitTestHandlers;
  private prettyPrinterHandlers: PrettyPrinterHandlers;
  private gitHandlers: GitHandlers;
  private ddicHandlers: DdicHandlers;
  private serviceBindingHandlers: ServiceBindingHandlers;
  private queryHandlers: QueryHandlers;
  private feedHandlers: FeedHandlers;
  private debugHandlers: DebugHandlers;
  private renameHandlers: RenameHandlers;
  private atcHandlers: AtcHandlers;
  private traceHandlers: TraceHandlers;
  private refactorHandlers: RefactorHandlers;
  private revisionHandlers: RevisionHandlers;

  constructor() {
    super(
      {
        name: "mcp-abap-abap-adt-api",
        version: "0.1.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    const missingVars = ['SAP_URL', 'SAP_USER', 'SAP_PASSWORD'].filter(v => !process.env[v]);
    if (missingVars.length > 0) {
      throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
    }

    this.adtClient = new ADTClient(
      process.env.SAP_URL as string,
      process.env.SAP_USER as string,
      process.env.SAP_PASSWORD as string,
      process.env.SAP_CLIENT as string,
      process.env.SAP_LANGUAGE as string
    );
    this.adtClient.stateful = session_types.stateful

    // Initialize handlers
    this.authHandlers = new AuthHandlers(this.adtClient);
    this.transportHandlers = new TransportHandlers(this.adtClient);
    this.objectHandlers = new ObjectHandlers(this.adtClient);
    this.classHandlers = new ClassHandlers(this.adtClient);
    this.codeAnalysisHandlers = new CodeAnalysisHandlers(this.adtClient);
    this.objectLockHandlers = new ObjectLockHandlers(this.adtClient);
    this.objectSourceHandlers = new ObjectSourceHandlers(this.adtClient);
    this.objectDeletionHandlers = new ObjectDeletionHandlers(this.adtClient);
    this.objectManagementHandlers = new ObjectManagementHandlers(this.adtClient);
    this.objectRegistrationHandlers = new ObjectRegistrationHandlers(this.adtClient);
    this.nodeHandlers = new NodeHandlers(this.adtClient);
    this.discoveryHandlers = new DiscoveryHandlers(this.adtClient);
    this.unitTestHandlers = new UnitTestHandlers(this.adtClient);
    this.prettyPrinterHandlers = new PrettyPrinterHandlers(this.adtClient);
    this.gitHandlers = new GitHandlers(this.adtClient);
    this.ddicHandlers = new DdicHandlers(this.adtClient);
    this.serviceBindingHandlers = new ServiceBindingHandlers(this.adtClient);
    this.queryHandlers = new QueryHandlers(this.adtClient);
    this.feedHandlers = new FeedHandlers(this.adtClient);
    this.debugHandlers = new DebugHandlers(this.adtClient);
    this.renameHandlers = new RenameHandlers(this.adtClient);
    this.atcHandlers = new AtcHandlers(this.adtClient);
    this.traceHandlers = new TraceHandlers(this.adtClient);
    this.refactorHandlers = new RefactorHandlers(this.adtClient);
    this.revisionHandlers = new RevisionHandlers(this.adtClient);


    // Setup tool handlers
    this.setupToolHandlers();
  }

  private serializeResult(result: any) {
    try {
      return {
        content: [{
          type: 'text',
          text: JSON.stringify(result, (key, value) =>
            typeof value === 'bigint' ? value.toString() : value
          )
        }]
      };
    } catch (error) {
      return this.handleError(new McpError(
        ErrorCode.InternalError,
        'Failed to serialize result'
      ));
    }
  }

  private handleError(error: unknown) {
    if (!(error instanceof Error)) {
      error = new Error(String(error));
    }
    if (error instanceof McpError) {
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            error: error.message,
            code: error.code
          })
        }],
        isError: true
      };
    }
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          error: 'Internal server error',
          code: ErrorCode.InternalError
        })
      }],
      isError: true
    };
  }

  private setupToolHandlers() {
    // List of write operations that are BLOCKED (commented out)
    const BLOCKED_WRITE_OPERATIONS = [
      'logout', 'dropSession',  // Auth
      'setTransportsConfig', 'createTransportsConfig', 'transportDelete', 'transportRelease', 'transportSetOwner', 'transportAddUser',  // Transport
      // 'lock', 'unLock',  // Lock - ENABLED
      'setObjectSource',  // Object Source
      'deleteObject',  // Object Deletion
      'createObject',  // Object Registration
      'fixEdits',  // Code Analysis
      'createTestInclude',  // Unit Test
      'setPrettyPrinterSetting',  // Pretty Printer
      'gitCreateRepo', 'gitPullRepo', 'gitUnlinkRepo', 'stageRepo', 'pushRepo', 'switchRepoBranch',  // Git
      'publishServiceBinding', 'unPublishServiceBinding',  // Service Binding
      'debuggerListen', 'debuggerDeleteListener', 'debuggerSetBreakpoints', 'debuggerDeleteBreakpoints', 'debuggerSaveSettings', 'debuggerSetVariableValue',  // Debugger
      'renameExecute',  // Rename
      'atcRequestExemption', 'atcChangeContact',  // ATC
      'tracesSetParameters', 'tracesCreateConfiguration', 'tracesDeleteConfiguration', 'tracesDelete',  // Traces
      'extractMethodExecute'  // Refactor
    ];

    this.setRequestHandler(ListToolsRequestSchema, async () => {
      // Collect tools from handlers and filter out blocked write operations
      const allTools = [
        // Auth handlers - FILTER: logout, dropSession blocked
        ...this.authHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Transport handlers - FILTER: multiple write ops blocked, createTransport ALLOWED
        ...this.transportHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Object handlers - all read-only
        ...this.objectHandlers.getTools(),

        // Class handlers - all read-only
        ...this.classHandlers.getTools(),

        // Code Analysis handlers - FILTER: fixEdits blocked
        ...this.codeAnalysisHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Lock handlers - ENABLED
        ...this.objectLockHandlers.getTools(),

        // Object Source handlers - FILTER: setObjectSource blocked
        ...this.objectSourceHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        /* === DISABLED: WRITE OPERATIONS - Deletion handlers ===
        ...this.objectDeletionHandlers.getTools(),
        === END DISABLED === */

        // Object Management handlers - activateObjects, activateByName ALLOWED
        ...this.objectManagementHandlers.getTools(),

        // Object Registration handlers - FILTER: createObject blocked
        ...this.objectRegistrationHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Node handlers - all read-only
        ...this.nodeHandlers.getTools(),

        // Discovery handlers - all read-only
        ...this.discoveryHandlers.getTools(),

        // Unit Test handlers - FILTER: createTestInclude blocked
        ...this.unitTestHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Pretty Printer handlers - FILTER: setPrettyPrinterSetting blocked
        ...this.prettyPrinterHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Git handlers - FILTER: multiple write ops blocked
        ...this.gitHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // DDIC handlers - all read-only
        ...this.ddicHandlers.getTools(),

        // Service Binding handlers - FILTER: publish/unpublish blocked
        ...this.serviceBindingHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Query handlers - all read-only
        ...this.queryHandlers.getTools(),

        // Feed handlers - all read-only
        ...this.feedHandlers.getTools(),

        // Debug handlers - FILTER: multiple write ops blocked
        ...this.debugHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Rename handlers - FILTER: renameExecute blocked
        ...this.renameHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // ATC handlers - FILTER: atcRequestExemption, atcChangeContact blocked
        ...this.atcHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Trace handlers - FILTER: multiple write ops blocked
        ...this.traceHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Refactor handlers - FILTER: extractMethodExecute blocked
        ...this.refactorHandlers.getTools().filter(t => !BLOCKED_WRITE_OPERATIONS.includes(t.name)),

        // Revision handlers - all read-only
        ...this.revisionHandlers.getTools(),

        // Health check
        {
          name: 'healthcheck',
          description: 'Check server health and connectivity',
          inputSchema: {
            type: 'object',
            properties: {}
          }
        }
      ];

      return {
        tools: allTools
      };
    });

    this.setRequestHandler(CallToolRequestSchema, async (request) => {
      try {
        let result: any;

        switch (request.params.name) {
          case 'login':
            /* === DISABLED: WRITE OPERATIONS ===
            case 'logout':
            case 'dropSession':
            === END DISABLED === */
            result = await this.authHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'transportInfo':
          case 'createTransport':  // ALLOWED: Create transport
          case 'hasTransportConfig':
          case 'transportConfigurations':
          case 'getTransportConfiguration':
          /* === DISABLED: WRITE OPERATIONS ===
          case 'setTransportsConfig':
          case 'createTransportsConfig':
          === END DISABLED === */
          case 'userTransports':
          case 'transportsByConfig':
          /* === DISABLED: WRITE OPERATIONS ===
          case 'transportDelete':
          case 'transportRelease':
          case 'transportSetOwner':
          case 'transportAddUser':
          === END DISABLED === */
          case 'systemUsers':
          case 'transportReference':
            result = await this.transportHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'lock':
          case 'unLock':
            result = await this.objectLockHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'objectStructure':
          case 'searchObject':
          case 'findObjectPath':
          case 'objectTypes':
          case 'reentranceTicket':
            result = await this.objectHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'classIncludes':
          case 'classComponents':
            result = await this.classHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'syntaxCheckCode':
          case 'syntaxCheckCdsUrl':
          case 'codeCompletion':
          case 'findDefinition':
          case 'usageReferences':
          case 'syntaxCheckTypes':
          case 'codeCompletionFull':
          case 'runClass':
          case 'codeCompletionElement':
          case 'usageReferenceSnippets':
          case 'fixProposals':
          /* === DISABLED: WRITE OPERATIONS ===
          case 'fixEdits':
          === END DISABLED === */
          case 'fragmentMappings':
          case 'abapDocumentation':
            result = await this.codeAnalysisHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'getObjectSource':
            /* === DISABLED: WRITE OPERATIONS ===
            case 'setObjectSource':
            === END DISABLED === */
            result = await this.objectSourceHandlers.handle(request.params.name, request.params.arguments);
            break;
          /* === DISABLED: WRITE OPERATIONS - Delete object ===
          case 'deleteObject':
              result = await this.objectDeletionHandlers.handle(request.params.name, request.params.arguments);
              break;
          === END DISABLED === */
          case 'activateObjects':  // ALLOWED: Activate objects
          case 'activateByName':   // ALLOWED: Activate objects by name
          case 'inactiveObjects':
            result = await this.objectManagementHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'objectRegistrationInfo':
          case 'validateNewObject':
            /* === DISABLED: WRITE OPERATIONS ===
            case 'createObject':
            === END DISABLED === */
            result = await this.objectRegistrationHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'nodeContents':
          case 'mainPrograms':
            result = await this.nodeHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'featureDetails':
          case 'collectionFeatureDetails':
          case 'findCollectionByUrl':
          case 'loadTypes':
          case 'adtDiscovery':
          case 'adtCoreDiscovery':
          case 'adtCompatibiliyGraph':
            result = await this.discoveryHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'unitTestRun':
          case 'unitTestEvaluation':
          case 'unitTestOccurrenceMarkers':
            /* === DISABLED: WRITE OPERATIONS ===
            case 'createTestInclude':
            === END DISABLED === */
            result = await this.unitTestHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'prettyPrinterSetting':
          /* === DISABLED: WRITE OPERATIONS ===
          case 'setPrettyPrinterSetting':
          === END DISABLED === */
          case 'prettyPrinter':
            result = await this.prettyPrinterHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'gitRepos':
          case 'gitExternalRepoInfo':
          /* === DISABLED: WRITE OPERATIONS ===
          case 'gitCreateRepo':
          case 'gitPullRepo':
          case 'gitUnlinkRepo':
          case 'stageRepo':
          case 'pushRepo':
          === END DISABLED === */
          case 'checkRepo':
          case 'remoteRepoInfo':
            /* === DISABLED: WRITE OPERATIONS ===
            case 'switchRepoBranch':
            === END DISABLED === */
            result = await this.gitHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'annotationDefinitions':
          case 'ddicElement':
          case 'ddicRepositoryAccess':
          case 'packageSearchHelp':
            result = await this.ddicHandlers.handle(request.params.name, request.params.arguments);
            break;
          /* === DISABLED: WRITE OPERATIONS ===
          case 'publishServiceBinding':
          case 'unPublishServiceBinding':
          === END DISABLED === */
          case 'bindingDetails':
            result = await this.serviceBindingHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'tableContents':
          case 'runQuery':
            result = await this.queryHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'feeds':
          case 'dumps':
            result = await this.feedHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'debuggerListeners':
          /* === DISABLED: WRITE OPERATIONS ===
          case 'debuggerListen':
          case 'debuggerDeleteListener':
          case 'debuggerSetBreakpoints':
          case 'debuggerDeleteBreakpoints':
          === END DISABLED === */
          case 'debuggerAttach':
          /* === DISABLED: WRITE OPERATIONS ===
          case 'debuggerSaveSettings':
          === END DISABLED === */
          case 'debuggerStackTrace':
          case 'debuggerVariables':
          case 'debuggerChildVariables':
          case 'debuggerStep':
          case 'debuggerGoToStack':
            /* === DISABLED: WRITE OPERATIONS ===
            case 'debuggerSetVariableValue':
            === END DISABLED === */
            result = await this.debugHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'renameEvaluate':
          case 'renamePreview':
            /* === DISABLED: WRITE OPERATIONS ===
            case 'renameExecute':
            === END DISABLED === */
            result = await this.renameHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'atcCustomizing':
          case 'atcCheckVariant':
          case 'createAtcRun':
          case 'atcWorklists':
          case 'atcUsers':
          case 'atcExemptProposal':
          /* === DISABLED: WRITE OPERATIONS ===
          case 'atcRequestExemption':
          === END DISABLED === */
          case 'isProposalMessage':
          case 'atcContactUri':
            /* === DISABLED: WRITE OPERATIONS ===
            case 'atcChangeContact':
            === END DISABLED === */
            result = await this.atcHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'tracesList':
          case 'tracesListRequests':
          case 'tracesHitList':
          case 'tracesDbAccess':
          case 'tracesStatements':
            /* === DISABLED: WRITE OPERATIONS ===
            case 'tracesSetParameters':
            case 'tracesCreateConfiguration':
            case 'tracesDeleteConfiguration':
            case 'tracesDelete':
            === END DISABLED === */
            result = await this.traceHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'extractMethodEvaluate':
          case 'extractMethodPreview':
            /* === DISABLED: WRITE OPERATIONS ===
            case 'extractMethodExecute':
            === END DISABLED === */
            result = await this.refactorHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'revisions':
            result = await this.revisionHandlers.handle(request.params.name, request.params.arguments);
            break;
          case 'healthcheck':
            result = { status: 'healthy', timestamp: new Date().toISOString() };
            break;
          default:
            throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${request.params.name}`);
        }

        return this.serializeResult(result);
      } catch (error) {
        return this.handleError(error);
      }
    });
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.connect(transport);
    console.error('MCP ABAP ADT API server running on stdio');

    // Handle shutdown
    process.on('SIGINT', async () => {
      await this.close();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      await this.close();
      process.exit(0);
    });

    // Handle errors
    this.onerror = (error) => {
      console.error('[MCP Error]', error);
    };
  }
}

// Create and run server instance
const server = new AbapAdtServer();
server.run().catch((error) => {
  console.error('Failed to start MCP server:', error);
  process.exit(1);
});

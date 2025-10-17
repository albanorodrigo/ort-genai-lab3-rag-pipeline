import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, any> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<any> {
    return next.handle().pipe(
      map((response: any) => {
        if (response && typeof response === 'object' && 'data' in response && 'meta' in response) {
          return {
            status: true,
            data: response.data,
            meta: response.meta,
            timestamp: new Date().toISOString(),
          };
        }

        return {
          status: true,
          data: response,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
